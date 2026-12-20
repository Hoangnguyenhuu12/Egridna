const request = require('supertest');
const app = require('../../app');
const { createTestUser } = require('../helpers/testUtils');

describe('Project icon', () => {
    let agent;

    beforeEach(async () => {
        const user = await createTestUser({ email: 'icon@example.com' });
        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
    });

    const save = (uid, icon) =>
        agent.patch(`/api/project/${uid}`).send({ icon });

    it('is empty at first, then keeps what was picked', async () => {
        const created = await agent.post('/api/project').send({ name: 'Trip' });
        expect(created.status).toBe(201);
        expect(created.body.icon).toBeNull();

        const { uid } = created.body;
        const saved = await save(uid, '1f1e8-1f1f3');
        expect(saved.status).toBe(200);
        expect(saved.body.icon).toBe('1f1e8-1f1f3');

        const list = await agent.get('/api/projects');
        expect(list.body.projects.find((p) => p.uid === uid).icon).toBe(
            '1f1e8-1f1f3'
        );

        expect((await save(uid, '')).body.icon).toBeNull();
    });

    it('refuses anything that is not a picture name', async () => {
        const { body } = await agent
            .post('/api/project')
            .send({ name: 'Trip' });
        for (const icon of [
            '../../etc/passwd',
            'http://x.y/z',
            5,
            'a'.repeat(40),
        ]) {
            expect((await save(body.uid, icon)).status).toBe(400);
        }
    });

    it('goes along into a template and back', async () => {
        const { body } = await agent
            .post('/api/project')
            .send({ name: 'Trip', icon: '1f994' });
        const template = await agent
            .post(`/api/project/${body.uid}/save-as-template`)
            .send({});
        expect(template.body.icon).toBe('1f994');
        const clone = await agent
            .post(`/api/template/${template.body.uid}/clone`)
            .send({ name: 'Again' });
        expect(clone.body.icon).toBe('1f994');
    });
});
