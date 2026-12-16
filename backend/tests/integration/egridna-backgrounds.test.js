'use strict';

// Egridna: page backgrounds uploaded from the user's own computer.

const request = require('supertest');
const app = require('../../app');
const { createTestUser } = require('../helpers/testUtils');

// The smallest valid PNG: one transparent pixel.
const PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64'
);

// Tests share the real uploads folder, so every user made here has their
// pictures removed afterwards.
const userIds = [];
afterEach(async () => {
    const { removeAllFor } = require('../../modules/users/backgrounds');
    for (const id of userIds.splice(0)) await removeAllFor(id);
});

const signIn = async (email) => {
    const user = await createTestUser({ email });
    userIds.push(user.id);
    const agent = request.agent(app);
    await agent.post('/api/login').send({ email, password: 'password123' });
    return agent;
};

const uploadOne = (agent, name = 'pic.png') =>
    agent.post('/api/profile/backgrounds').attach('background', PNG, {
        filename: name,
        contentType: 'image/png',
    });

describe('Egridna uploaded backgrounds', () => {
    it('uploads a picture, lists it and serves it to its owner', async () => {
        const agent = await signIn('owner@example.com');

        const created = await uploadOne(agent);
        expect(created.status).toBe(201);
        expect(created.body.background.id).toMatch(/^upload:bg-\d+-/);

        const list = await agent.get('/api/profile/backgrounds');
        expect(list.body.max).toBe(5);
        expect(list.body.backgrounds).toHaveLength(1);

        const file = await agent.get(`/api${created.body.background.url}`);
        expect(file.status).toBe(200);
    });

    it('keeps one user out of another user’s pictures', async () => {
        const owner = await signIn('a@example.com');
        const created = await uploadOne(owner);
        const other = await signIn('b@example.com');

        const file = await other.get(`/api${created.body.background.url}`);
        expect(file.status).toBe(403);

        const removed = await other.delete(
            `/api/profile/backgrounds/${created.body.background.filename}`
        );
        expect(removed.status).toBe(404);

        const list = await other.get('/api/profile/backgrounds');
        expect(list.body.backgrounds).toHaveLength(0);
    });

    it('refuses a sixth picture', async () => {
        const agent = await signIn('full@example.com');
        for (let i = 0; i < 5; i++) {
            expect((await uploadOne(agent, `p${i}.png`)).status).toBe(201);
        }

        const sixth = await uploadOne(agent, 'p6.png');
        expect(sixth.status).toBe(400);
        const list = await agent.get('/api/profile/backgrounds');
        expect(list.body.backgrounds).toHaveLength(5);
    });

    it('refuses a file that is not a picture', async () => {
        const agent = await signIn('text@example.com');

        const res = await agent
            .post('/api/profile/backgrounds')
            .attach('background', Buffer.from('hello'), {
                filename: 'a.txt',
                contentType: 'text/plain',
            });
        expect(res.status).toBe(400);
    });

    it('deletes a picture', async () => {
        const agent = await signIn('del@example.com');
        const created = await uploadOne(agent);

        const removed = await agent.delete(
            `/api/profile/backgrounds/${created.body.background.filename}`
        );
        expect(removed.status).toBe(204);
        const list = await agent.get('/api/profile/backgrounds');
        expect(list.body.backgrounds).toHaveLength(0);
    });
});
