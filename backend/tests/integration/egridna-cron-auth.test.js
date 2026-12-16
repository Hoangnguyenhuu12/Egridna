// Egridna: /api/internal/cron only runs with the right Bearer secret.
const request = require('supertest');
const app = require('../../app');

describe('GET /api/internal/cron', () => {
    const saved = process.env.CRON_SECRET;
    afterEach(() => {
        process.env.CRON_SECRET = saved;
    });

    it('refuses a request without the secret', async () => {
        process.env.CRON_SECRET = 'right-secret';
        const res = await request(app).get('/api/internal/cron');
        expect(res.status).toBe(401);
    });

    it('refuses a wrong secret of any length', async () => {
        process.env.CRON_SECRET = 'right-secret';
        for (const value of ['Bearer wrong', 'Bearer right-secreX', 'x']) {
            const res = await request(app)
                .get('/api/internal/cron')
                .set('Authorization', value);
            expect(res.status).toBe(401);
        }
    });

    it('refuses everything when no secret is set', async () => {
        delete process.env.CRON_SECRET;
        const res = await request(app)
            .get('/api/internal/cron')
            .set('Authorization', 'Bearer ');
        expect(res.status).toBe(401);
    });

    it('accepts the right secret', async () => {
        process.env.CRON_SECRET = 'right-secret';
        const res = await request(app)
            .get('/api/internal/cron')
            .set('Authorization', 'Bearer right-secret');
        expect(res.status).toBe(200);
    });
});
