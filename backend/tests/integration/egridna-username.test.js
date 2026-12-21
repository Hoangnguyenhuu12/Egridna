const request = require('supertest');

const mockSentEmails = [];
jest.mock('../../services/emailService', () => ({
    isEmailEnabled: () => true,
    initializeEmailService: () => {},
    verifyEmailConnection: async () => ({ success: true }),
    sendEmail: async (message) => {
        mockSentEmails.push(message);
        return { success: true, messageId: 'test' };
    },
}));

const app = require('../../app');
const { User, Setting } = require('../../models');
const { createTestUser } = require('../helpers/testUtils');
const { usernameProblem } = require('../../modules/auth/username');

let counter = 0;
const freshName = () => `user${Date.now() % 100000000}${counter++}`;

describe('Egridna usernames', () => {
    beforeEach(async () => {
        mockSentEmails.length = 0;
        await Setting.upsert({ key: 'registration_enabled', value: 'true' });
    });

    it('checks the rules: 3 to 20 letters and digits, a letter first', () => {
        expect(usernameProblem('ab')).toMatch(/at least 3/);
        expect(usernameProblem('a'.repeat(21))).toMatch(/at most 20/);
        expect(usernameProblem('1abc')).toMatch(/start with a letter/);
        expect(usernameProblem('hoà ng')).toMatch(/only use letters/);
        expect(usernameProblem('ho_ang')).toMatch(/only use letters/);
        expect(usernameProblem('Admin')).toMatch(/not available/);
        expect(usernameProblem('Hoang12')).toBeNull();
        expect(usernameProblem('abc')).toBeNull();
    });

    it('signs up with only a username and is signed in straight away', async () => {
        const agent = request.agent(app);
        const name = freshName();

        const res = await agent
            .post('/api/register')
            .send({ username: name.toUpperCase(), password: 'password123' });

        expect(res.status).toBe(201);
        expect(res.body.signed_in).toBe(true);
        expect(res.body.user.username).toBe(name);
        expect(res.body.user.email).toBeNull();
        expect(mockSentEmails).toHaveLength(0);

        const me = await agent.get('/api/current_user');
        expect(me.body.user?.uid || me.body.uid).toBe(res.body.user.uid);
    });

    it('with an email it still needs the email verified first', async () => {
        const name = freshName();
        const email = `${name}@example.com`;

        const res = await request(app)
            .post('/api/register')
            .send({ username: name, email, password: 'password123' });

        expect(res.status).toBe(201);
        expect(res.body.signed_in).toBeUndefined();
        expect(mockSentEmails).toHaveLength(1);
        const user = await User.findOne({ where: { email } });
        expect(user.username).toBe(name);

        const login = await request(app)
            .post('/api/login')
            .send({ identifier: name, password: 'password123' });
        expect(login.status).toBe(403);
        expect(login.body.email_not_verified).toBe(true);
    });

    it('needs a valid, free username to sign up', async () => {
        const missing = await request(app)
            .post('/api/register')
            .send({
                email: `${freshName()}@example.com`,
                password: 'password123',
            });
        expect(missing.status).toBe(400);
        expect(missing.body.field).toBe('username');

        const name = freshName();
        await request(app)
            .post('/api/register')
            .send({ username: name, password: 'password123' });
        const taken = await request(app)
            .post('/api/register')
            .send({ username: name.toUpperCase(), password: 'password123' });
        expect(taken.status).toBe(400);
        expect(taken.body.username_taken).toBe(true);
    });

    it('signs in with the email or the username, in any case', async () => {
        const user = await createTestUser({
            email: `${freshName()}@example.com`,
        });
        const name = freshName();
        await user.update({ username: name });

        const byName = await request(app)
            .post('/api/login')
            .send({ identifier: name.toUpperCase(), password: 'password123' });
        expect(byName.status).toBe(200);
        expect(byName.body.user.username).toBe(name);

        const byEmail = await request(app)
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
        expect(byEmail.status).toBe(200);

        const unknown = await request(app)
            .post('/api/login')
            .send({ identifier: 'nobodyhere', password: 'password123' });
        expect(unknown.status).toBe(401);
        expect(unknown.body.errors[0]).toMatch(/username/);
        expect(unknown.body.field).toBe('email');
    });

    it('sends a reset link for a username, or says to ask an admin', async () => {
        const withEmail = await createTestUser({
            email: `${freshName()}@example.com`,
        });
        const name = freshName();
        await withEmail.update({ username: name });

        const sent = await request(app)
            .post('/api/forgot-password')
            .send({ identifier: name });
        expect(sent.status).toBe(200);
        expect(mockSentEmails.map((m) => m.to)).toContain(withEmail.email);

        const noEmailName = freshName();
        await request(app)
            .post('/api/register')
            .send({ username: noEmailName, password: 'password123' });
        const none = await request(app)
            .post('/api/forgot-password')
            .send({ identifier: noEmailName });
        expect(none.status).toBe(400);
        expect(none.body.no_email).toBe(true);
    });

    it('sets, changes and removes the username in the profile', async () => {
        const user = await createTestUser({
            email: `${freshName()}@example.com`,
        });
        const agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });

        const name = freshName();
        const set = await agent.patch('/api/profile').send({ username: name });
        expect(set.status).toBe(200);
        expect(set.body.username).toBe(name);

        const bad = await agent.patch('/api/profile').send({ username: 'x' });
        expect(bad.status).toBe(400);

        const other = await createTestUser({
            email: `${freshName()}@example.com`,
        });
        const otherName = freshName();
        await other.update({ username: otherName });
        const taken = await agent
            .patch('/api/profile')
            .send({ username: otherName });
        expect(taken.status).toBe(400);
        expect(taken.body.error).toMatch(/taken/);

        const cleared = await agent
            .patch('/api/profile')
            .send({ username: '' });
        expect(cleared.status).toBe(200);
        expect(cleared.body.username).toBeNull();
    });

    it('keeps a username on an account that has no email', async () => {
        const agent = request.agent(app);
        const name = freshName();
        await agent
            .post('/api/register')
            .send({ username: name, password: 'password123' });

        const res = await agent.patch('/api/profile').send({ username: '' });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/needs a username/);
    });
});
