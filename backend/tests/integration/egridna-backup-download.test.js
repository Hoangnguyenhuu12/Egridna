const request = require('supertest');
const app = require('../../app');
const { getConfig } = require('../../config/config');
const { createTestUser } = require('../helpers/testUtils');

// Egridna: on Vercel the saved backup file does not last, so the export
// answer carries the backup itself for the browser to save.
describe('backup export on a serverless host', () => {
    const config = getConfig();
    let agent;

    beforeEach(async () => {
        const user = await createTestUser({
            email: `bkdl_${Date.now()}@example.com`,
        });
        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
    });

    afterEach(() => {
        config.serverless = false;
    });

    it('sends the backup back with the answer', async () => {
        config.serverless = true;
        const res = await agent.post('/api/backup/export');
        expect(res.status).toBe(200);
        expect(res.body.backup.uid).toBeTruthy();
        expect(res.body.download.data).toBeDefined();

        // The saved file must be one the Import tab takes back.
        const check = await agent
            .post('/api/backup/validate')
            .attach(
                'backup',
                Buffer.from(JSON.stringify(res.body.download)),
                'egridna-backup.json'
            );
        expect(check.status).toBe(200);
        expect(check.body.valid).toBe(true);
    });

    it('leaves it out on a normal server', async () => {
        const res = await agent.post('/api/backup/export');
        expect(res.status).toBe(200);
        expect(res.body.download).toBeUndefined();
    });
});
