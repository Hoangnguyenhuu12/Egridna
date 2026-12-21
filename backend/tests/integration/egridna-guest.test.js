'use strict';

// Egridna: guest mode, from "Try without an account" to a real account.

const request = require('supertest');
const app = require('../../app');
const { User, Task, Role, Project } = require('../../models');
const guestService = require('../../modules/guest/service');
const { createTestUser } = require('../helpers/testUtils');

const startGuest = async (language = 'vi') => {
    const agent = request.agent(app);
    const res = await agent.post('/api/guest/start').send({ language });
    return { agent, res };
};

describe('Egridna guest mode', () => {
    it('opens a temporary account with sample tasks and signs it in', async () => {
        const { agent, res } = await startGuest();
        expect(res.status).toBe(201);
        expect(res.body.user.is_guest).toBe(true);
        expect(res.body.user.email_verified).toBe(false);

        const me = await agent.get('/api/current_user');
        expect(me.body.user.is_guest).toBe(true);

        const user = await User.findOne({ where: { uid: me.body.user.uid } });
        expect(
            await Task.count({ where: { user_id: user.id } })
        ).toBeGreaterThan(5);
        const role = await Role.findOne({ where: { user_id: user.id } });
        expect(role.is_admin).toBe(false);
    });

    it('seeds English content when asked for English', async () => {
        const { agent } = await startGuest('en');
        const me = await agent.get('/api/current_user');
        const user = await User.findOne({ where: { uid: me.body.user.uid } });
        const names = (await Task.findAll({ where: { user_id: user.id } })).map(
            (t) => t.name
        );
        expect(names).toContain('Call grandma');
    });

    it('turns all sample tasks and projects over when the language changes', async () => {
        const namesOf = async (agent) => {
            const me = await agent.get('/api/current_user');
            const user = await User.findOne({
                where: { uid: me.body.user.uid },
            });
            const where = { user_id: user.id };
            const rows = [
                ...(await Task.findAll({ where })),
                ...(await Project.findAll({ where })),
            ];
            return rows.map((row) => row.name).sort();
        };
        const { agent: english } = await startGuest('en');
        const { agent } = await startGuest('vi');
        expect(await namesOf(agent)).toContain('Gọi điện cho bà');

        await agent.patch('/api/profile').send({ language: 'en' });
        expect(await namesOf(agent)).toEqual(await namesOf(english));
    });

    it('keeps a guest out of API keys and password changes', async () => {
        const { agent } = await startGuest();
        const key = await agent
            .post('/api/profile/api-keys')
            .send({ name: 'x' });
        expect(key.status).toBe(403);
        const pw = await agent
            .post('/api/profile/change-password')
            .send({ currentPassword: 'a', newPassword: 'abcdefgh1' });
        expect(pw.status).toBe(403);
    });

    it('turns the guest into an unverified account that keeps its data', async () => {
        const { agent } = await startGuest();
        const before = await agent.get('/api/current_user');
        const user = await User.findOne({
            where: { uid: before.body.user.uid },
        });
        const tasks = await Task.count({ where: { user_id: user.id } });

        const res = await agent
            .post('/api/guest/convert')
            .send({ email: 'newperson@example.com', password: 'password123' });
        expect(res.status).toBe(200);
        expect(res.body.user.is_guest).toBe(false);
        expect(res.body.user.email_verified).toBe(false);
        expect(res.body.user.email).toBe('newperson@example.com');

        await user.reload();
        expect(user.is_guest).toBe(false);
        expect(await Task.count({ where: { user_id: user.id } })).toBe(tasks);
    });

    it('refuses an email that already has an account', async () => {
        await createTestUser({ email: 'taken@example.com' });
        const { agent } = await startGuest();

        const res = await agent
            .post('/api/guest/convert')
            .send({ email: 'taken@example.com', password: 'password123' });
        expect(res.status).toBe(400);
    });

    it('refuses to convert an ordinary account', async () => {
        await createTestUser({ email: 'real@example.com' });
        const agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: 'real@example.com', password: 'password123' });

        const res = await agent
            .post('/api/guest/convert')
            .send({ email: 'other@example.com', password: 'password123' });
        expect(res.status).toBe(403);
    });

    it('deletes guests idle for more than a day, and keeps the rest', async () => {
        const { agent: oldAgent } = await startGuest();
        const old = await oldAgent.get('/api/current_user');
        const { agent: freshAgent } = await startGuest();
        const fresh = await freshAgent.get('/api/current_user');

        await User.update(
            { guest_last_active_at: new Date(Date.now() - 25 * 3600 * 1000) },
            { where: { uid: old.body.user.uid } }
        );
        const removed = await guestService.cleanupIdleGuests();

        expect(removed).toBe(1);
        expect(
            await User.findOne({ where: { uid: old.body.user.uid } })
        ).toBeNull();
        expect(
            await User.findOne({ where: { uid: fresh.body.user.uid } })
        ).not.toBeNull();
    });
});
