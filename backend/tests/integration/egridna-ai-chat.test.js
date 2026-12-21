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

    it('answers offline without a key, and needs a signed-in user', async () => {
        delete process.env.LLM_API_KEY;

        const status = await agent.get('/api/ai-chat/status');
        expect(status.body).toEqual({ mode: 'offline', provider: null });

        const hello = await say('xin chào');
        expect(hello.status).toBe(200);
        expect(hello.body.mode).toBe('offline');
        expect(hello.body.reply).toMatch(/offline/);
        expect(mockCreate).not.toHaveBeenCalled();

        const anonymous = await request(app)
            .post('/api/ai-chat')
            .send({ messages: [{ role: 'user', content: 'hi' }] });
        expect(anonymous.status).toBe(401);
    });

    it('adds, lists and finishes tasks offline', async () => {
        delete process.env.LLM_API_KEY;

        const add = await say('Thêm việc Mua sữa tươi');
        expect(add.body.reply).toBe('Đã thêm việc “Mua sữa tươi”.');
        const task = await Task.findOne({
            where: { user_id: user.id, name: 'Mua sữa tươi' },
        });
        expect(task).not.toBeNull();
        await task.update({ status: 1 });

        const today = await say('hôm nay có gì?');
        expect(today.body.reply).toContain('Mua sữa tươi');

        const done = await say('xong việc mua sữa tươi');
        expect(done.body.reply).toContain('Mua sữa tươi');
        expect(done.body.actions).toEqual([
            { tool: 'complete_task', ok: true },
        ]);
        await task.reload();
        expect(task.status).toBe(Task.STATUS.DONE);
        // Finishing offline earns coins like a tap.
        await new Promise((r) => setTimeout(r, 50));
        expect(
            await CoinTransaction.count({ where: { task_id: task.id } })
        ).toBe(1);

        const faq = await say('làm sao để kiếm xu?');
        expect(faq.body.reply).toMatch(/xu/);
    });

    it('falls back to offline and says so when the key stops working', async () => {
        const unauthorized = Object.assign(new Error('Incorrect API key'), {
            status: 401,
        });
        mockCreate.mockRejectedValueOnce(unauthorized);

        const res = await say('xin chào');
        expect(res.status).toBe(200);
        expect(res.body.mode).toBe('offline');
        expect(res.body.key_problem).toBe('invalid');

        const quota = Object.assign(new Error('Resource exhausted'), {
            status: 429,
        });
        mockCreate.mockRejectedValueOnce(quota);
        const later = await say('xin chào');
        expect(later.body.key_problem).toBe('quota');
    });

    it('answers questions about today from what the Today page shows', async () => {
        await Task.create({
            user_id: user.id,
            name: 'Wipe the desk',
            status: 1,
        });
        await Task.create({
            user_id: user.id,
            name: 'Someday task',
            status: 0,
        });
        await Task.create({
            user_id: user.id,
            name: 'Brush teeth',
            habit_mode: true,
            recurrence_type: 'daily',
            habit_target_count: 1,
            habit_frequency_period: 'daily',
        });
        mockCreate
            .mockResolvedValueOnce(toolCall([['get_today', {}]]))
            .mockResolvedValueOnce(answer('ok'));

        const res = await say('Hôm nay tôi có việc gì?');
        expect(res.status).toBe(200);

        const toolMessage = mockCreate.mock.calls[1][0].messages.find(
            (m) => m.role === 'tool'
        );
        const today = JSON.parse(toolMessage.content);
        expect(today.tasks.map((t) => t.name)).toEqual(['Wipe the desk']);
        expect(today.tasks[0].status).toBe('in_progress');
        expect(today.habits.map((h) => h.name)).toEqual(['Brush teeth']);
        expect(today.habits[0].done_today).toBe(false);
    });

    it('keeps habits out of list_tasks', async () => {
        await Task.create({ user_id: user.id, name: 'Real task', status: 0 });
        await Task.create({
            user_id: user.id,
            name: 'A habit',
            habit_mode: true,
            recurrence_type: 'daily',
        });
        mockCreate
            .mockResolvedValueOnce(toolCall([['list_tasks', {}]]))
            .mockResolvedValueOnce(answer('ok'));

        await say('Liệt kê việc của tôi');

        const toolMessage = mockCreate.mock.calls[1][0].messages.find(
            (m) => m.role === 'tool'
        );
        const names = JSON.parse(toolMessage.content).tasks.map((t) => t.name);
        expect(names).toContain('Real task');
        expect(names).not.toContain('A habit');
    });
});
