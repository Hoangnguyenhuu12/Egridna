const mockCreate = jest.fn();

jest.mock('openai', () => jest.fn());

const OpenAI = require('openai');
const request = require('supertest');
const app = require('../../app');
const { Task, CoinTransaction } = require('../../models');
const { createTestUser } = require('../helpers/testUtils');

// One model turn that calls tools, then one that answers.
const toolCall = (calls) => ({
    choices: [
        {
            message: {
                content: null,
                tool_calls: calls.map(([name, args], i) => ({
                    id: `call_${i}_${name}`,
                    type: 'function',
                    function: { name, arguments: JSON.stringify(args) },
                })),
            },
        },
    ],
    usage: { total_tokens: 10 },
});
const answer = (content) => ({
    choices: [{ message: { content } }],
    usage: { total_tokens: 10 },
});

describe('Egridna AI chat', () => {
    let user, agent;

    beforeEach(async () => {
        process.env.LLM_API_KEY = 'test-key';
        mockCreate.mockReset();
        OpenAI.mockImplementation(() => ({
            chat: { completions: { create: (...a) => mockCreate(...a) } },
        }));
        user = await createTestUser({
            email: `ai-chat-${Date.now()}@example.com`,
            timezone: 'Asia/Ho_Chi_Minh',
        });
        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
    });

    afterEach(() => {
        delete process.env.LLM_API_KEY;
    });

    const say = (text) =>
        agent
            .post('/api/ai-chat')
            .send({ messages: [{ role: 'user', content: text }] });

    it('creates a task through the tools and answers', async () => {
        mockCreate
            .mockResolvedValueOnce(
                toolCall([['create_task', { name: 'Tập piano 30 phút' }]])
            )
            .mockResolvedValueOnce(answer('Đã thêm việc "Tập piano 30 phút".'));

        const res = await say('Thêm việc tập piano 30 phút');

        expect(res.status).toBe(200);
        expect(res.body.reply).toBe('Đã thêm việc "Tập piano 30 phút".');
        expect(res.body.actions).toEqual([{ tool: 'create_task', ok: true }]);
        const task = await Task.findOne({
            where: { user_id: user.id, name: 'Tập piano 30 phút' },
        });
        expect(task).not.toBeNull();

        // The model is told the date, the language and is given only the
        // allowed tools, with schemas Gemini accepts.
        const first = mockCreate.mock.calls[0][0];
        expect(first.messages[0].content).toContain('Asia/Ho_Chi_Minh');
        const names = first.tools.map((t) => t.function.name);
        expect(names).toContain('create_habit');
        expect(names).not.toContain('delete_person');
        expect(JSON.stringify(first.tools)).not.toMatch(/"type":\[/);
        // The tool result goes back to the model.
        const second = mockCreate.mock.calls[1][0];
        expect(second.messages.at(-1).role).toBe('tool');
    });

    it('earns the usual coins when it completes a task', async () => {
        const task = await Task.create({
            name: 'Giặt đồ',
            user_id: user.id,
            priority: 1,
        });
        mockCreate
            .mockResolvedValueOnce(
                toolCall([['complete_task', { id: task.uid }]])
            )
            .mockResolvedValueOnce(answer('Xong rồi!'));

        const res = await say('Mình giặt đồ xong rồi');

        expect(res.status).toBe(200);
        await task.reload();
        expect(task.status).toBe(2);
        const earned = await CoinTransaction.sum('amount', {
            where: { user_id: user.id },
        });
        expect(earned).toBeGreaterThan(0);
    });

    it('holds a delete for the button and runs it once confirmed', async () => {
        const task = await Task.create({ name: 'Việc cũ', user_id: user.id });
        mockCreate
            .mockResolvedValueOnce(
                toolCall([['delete_task', { id: task.uid }]])
            )
            .mockResolvedValueOnce(answer('Bấm nút để xác nhận xoá.'));

        const res = await say('Xoá việc cũ đi');

        expect(res.status).toBe(200);
        expect(res.body.pending).toEqual([
            { tool: 'delete_task', args: { id: task.uid }, label: 'Việc cũ' },
        ]);
        expect(await Task.findByPk(task.id)).not.toBeNull();

        const confirm = await agent
            .post('/api/ai-chat/confirm')
            .send({ tool: 'delete_task', args: { id: task.uid } });
        expect(confirm.status).toBe(200);
        expect(await Task.findByPk(task.id)).toBeNull();
    });

    it('confirms only deletes, and only the user’s own items', async () => {
        const create = await agent
            .post('/api/ai-chat/confirm')
            .send({ tool: 'create_task', args: { name: 'x' } });
        expect(create.status).toBe(400);

        const other = await createTestUser({
            email: `ai-chat-other-${Date.now()}@example.com`,
        });
        const theirs = await Task.create({
            name: 'Not yours',
            user_id: other.id,
        });
        const res = await agent
            .post('/api/ai-chat/confirm')
            .send({ tool: 'delete_task', args: { id: theirs.uid } });
        expect(res.status).toBe(400);
        expect(await Task.findByPk(theirs.id)).not.toBeNull();
    });

    it('passes a tool error back to the model instead of failing', async () => {
        mockCreate
            .mockResolvedValueOnce(
                toolCall([['complete_task', { id: 'nope' }]])
            )
            .mockResolvedValueOnce(answer('Không tìm thấy việc đó.'));

        const res = await say('Xong việc nope');

        expect(res.status).toBe(200);
        expect(res.body.actions).toEqual([
            { tool: 'complete_task', ok: false },
        ]);
        const toolMessage = mockCreate.mock.calls[1][0].messages.at(-1);
        expect(toolMessage.content).toContain('error');
    });

    it('says when AI is not set up, and needs a signed-in user', async () => {
        delete process.env.LLM_API_KEY;
        const res = await say('hi');
        expect(res.status).toBe(503);
        expect(res.body.code).toBe('AI_NOT_CONFIGURED');

        const anonymous = await request(app)
            .post('/api/ai-chat')
            .send({ messages: [{ role: 'user', content: 'hi' }] });
        expect(anonymous.status).toBe(401);
    });
});
