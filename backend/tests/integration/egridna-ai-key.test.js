const mockCreate = jest.fn();
jest.mock('openai', () => jest.fn());

const OpenAI = require('openai');
const dns = require('dns');
const request = require('supertest');
const app = require('../../app');
const { createTestUser } = require('../helpers/testUtils');
const { detectProvider } = require('../../modules/ai-assistant/keyProviders');

describe('Egridna: paste your own AI key', () => {
    let agent;
    const saved = { ...process.env };

    beforeEach(async () => {
        process.env.TUDUDI_SESSION_SECRET = 'x'.repeat(64);
        process.env.EGRIDNA_TEST_AI_KEYS = '1';
        delete process.env.LLM_API_KEY;
        mockCreate.mockReset();
        OpenAI.mockImplementation(() => ({
            chat: { completions: { create: (...a) => mockCreate(...a) } },
        }));
        jest.spyOn(dns.promises, 'lookup').mockResolvedValue([
            { address: '93.184.216.34', family: 4 },
        ]);
        const user = await createTestUser({
            email: `ai-key-${Date.now()}@example.com`,
        });
        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
    });

    afterEach(() => {
        process.env = { ...saved };
        jest.restoreAllMocks();
    });

    const save = (key) =>
        agent.put('/api/profile/ai-settings').send({ ai_api_key: key });

    it('tells the services apart by the key alone', () => {
        expect(detectProvider('AIzaSyabc')?.id).toBe('gemini');
        expect(detectProvider('gsk_abc')?.id).toBe('groq');
        expect(detectProvider('sk-or-v1-abc')?.id).toBe('openrouter');
        expect(detectProvider('sk-proj-abc')?.id).toBe('openai');
        expect(detectProvider('hello')).toBeNull();
    });

    it('fills in the service and model, and turns the chat online', async () => {
        mockCreate.mockResolvedValue({
            choices: [{ message: { content: 'OK' } }],
        });
        const res = await save('  AIzaSyTestKey1234  ');
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            ai_provider: 'Google Gemini',
            ai_model: 'gemini-2.5-flash',
            ai_api_key_set: true,
            ai_api_key_last4: '1234',
            warning: null,
        });
        expect(mockCreate).toHaveBeenCalledTimes(1);

        const status = await agent.get('/api/ai-chat/status');
        expect(status.body).toEqual({
            mode: 'online',
            provider: 'Google Gemini',
        });

        // Removing the key goes back offline.
        const cleared = await save('');
        expect(cleared.body).toMatchObject({
            ai_api_key_set: false,
            ai_provider: null,
            ai_model: null,
        });
        expect((await agent.get('/api/ai-chat/status')).body.mode).toBe(
            'offline'
        );
    });

    it('refuses a key that does not work, or one it does not know', async () => {
        mockCreate.mockRejectedValue(
            Object.assign(new Error('API key not valid'), { status: 400 })
        );
        const wrong = await save('AIzaWrongKey');
        expect(wrong.status).toBe(400);
        expect(wrong.body.error).toMatch(/does not work/);
        expect(
            (await agent.get('/api/profile/ai-settings')).body.ai_api_key_set
        ).toBe(false);

        const unknown = await save('just-some-text');
        expect(unknown.status).toBe(400);
        expect(unknown.body.error).toMatch(/not one we recognise/);
    });

    it('switches service when a key of another kind replaces the old one', async () => {
        mockCreate.mockResolvedValue({
            choices: [{ message: { content: 'OK' } }],
        });
        await save('AIzaFirstKey');
        // The page sends back the stored service and model with the new key.
        const res = await agent.put('/api/profile/ai-settings').send({
            ai_api_key: 'gsk_secondKey',
            ai_base_url:
                'https://generativelanguage.googleapis.com/v1beta/openai/',
            ai_model: 'gemini-2.5-flash',
        });
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            ai_provider: 'Groq',
            ai_model: 'llama-3.3-70b-versatile',
        });
    });

    it('keeps a key whose plan is used up, with a warning', async () => {
        mockCreate.mockRejectedValue(
            Object.assign(new Error('quota'), { status: 429 })
        );
        const res = await save('gsk_usedUpKey');
        expect(res.status).toBe(200);
        expect(res.body.ai_api_key_set).toBe(true);
        expect(res.body.warning).toMatch(/no requests left/);
    });
});
