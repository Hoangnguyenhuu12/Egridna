const request = require('supertest');
const app = require('../../app');
const { CoinTransaction, sequelize } = require('../../models');
const coins = require('../../modules/rewards/coins');
const { loginRun, loginBonusFor } = require('../../modules/rewards/service');
const { createTestUser } = require('../helpers/testUtils');

// Egridna: a coin for opening the app each day, and a bonus on day 7, 14 and
// 30 of opening it every day.
describe('Egridna coins for opening the app', () => {
    describe('the run of days', () => {
        it('counts the days in a row ending today', () => {
            expect(loginRun([], '2026-12-21')).toBe(0);
            expect(
                loginRun(
                    ['2026-12-21', '2026-12-20', '2026-12-19'],
                    '2026-12-21'
                )
            ).toBe(3);
            // A missed day starts again.
            expect(
                loginRun(
                    ['2026-12-21', '2026-12-19', '2026-12-18'],
                    '2026-12-21'
                )
            ).toBe(1);
            // Crosses a month.
            expect(
                loginRun(
                    ['2027-01-01', '2026-12-31', '2026-12-30'],
                    '2027-01-01'
                )
            ).toBe(3);
        });

        it('pays 3 on day 7 and 14 and 5 on day 30', () => {
            expect(loginBonusFor(1)).toEqual({
                bonus: null,
                next: { days: 7, coins: 3 },
            });
            expect(loginBonusFor(7).bonus).toEqual({ days: 7, coins: 3 });
            expect(loginBonusFor(14).bonus).toEqual({ days: 14, coins: 3 });
            expect(loginBonusFor(30)).toEqual({
                bonus: { days: 30, coins: 5 },
                next: null,
            });
            expect(loginBonusFor(8).bonus).toBeNull();
        });
    });

    describe('POST /api/coins/visit', () => {
        let user, agent;

        beforeEach(async () => {
            user = await createTestUser({ email: 'visit@example.com' });
            agent = request.agent(app);
            await agent.post('/api/login').send({
                email: 'visit@example.com',
                password: 'password123',
            });
        });

        // Days the app was opened before today, 1 meaning yesterday.
        const openedDaysAgo = async (...daysAgo) => {
            for (const ago of daysAgo) {
                const row = await CoinTransaction.create({
                    user_id: user.id,
                    kind: coins.KIND.LOGIN_DAY,
                    amount: coins.LOGIN_DAY_COINS,
                });
                await sequelize.query(
                    `UPDATE coin_transactions
                     SET created_at = NOW() - make_interval(days => :ago)
                     WHERE id = :id`,
                    { replacements: { ago, id: row.id } }
                );
            }
        };

        const balance = async () =>
            (await agent.get('/api/coins')).body.balance;

        it('gives one coin the first time a day, and nothing after', async () => {
            const first = await agent.post('/api/coins/visit');
            expect(first.status).toBe(200);
            expect(first.body).toMatchObject({
                first_today: true,
                amount: 1,
                bonus: null,
                run: 1,
                next: { days: 7, coins: 3 },
                balance: 1,
            });

            const again = await agent.post('/api/coins/visit');
            expect(again.body).toMatchObject({
                first_today: false,
                amount: 0,
                run: 1,
            });
            expect(await balance()).toBe(1);
        });

        it('adds 3 on the 7th day in a row', async () => {
            await openedDaysAgo(1, 2, 3, 4, 5, 6);
            const res = await agent.post('/api/coins/visit');
            expect(res.body).toMatchObject({
                amount: 4,
                bonus: { days: 7, coins: 3 },
                run: 7,
                next: { days: 14, coins: 3 },
            });
            const bonus = await CoinTransaction.findOne({
                where: { user_id: user.id, kind: coins.KIND.LOGIN_STREAK },
            });
            expect(bonus).toMatchObject({ amount: 3, label: '7' });

            // Not twice on the same day.
            await agent.post('/api/coins/visit');
            expect(
                await CoinTransaction.count({
                    where: { user_id: user.id, kind: coins.KIND.LOGIN_STREAK },
                })
            ).toBe(1);
        });

        it('adds 5 on the 30th day in a row', async () => {
            await openedDaysAgo(...Array.from({ length: 29 }, (_, i) => i + 1));
            const res = await agent.post('/api/coins/visit');
            expect(res.body).toMatchObject({
                amount: 6,
                bonus: { days: 30, coins: 5 },
                run: 30,
                next: null,
            });
        });

        it('starts the run again after a missed day', async () => {
            // Six days in a row, then a gap yesterday.
            await openedDaysAgo(2, 3, 4, 5, 6, 7);
            const res = await agent.post('/api/coins/visit');
            expect(res.body).toMatchObject({ amount: 1, bonus: null, run: 1 });
        });

        it('pays once for two loads at the same moment', async () => {
            const loads = await Promise.all([
                agent.post('/api/coins/visit'),
                agent.post('/api/coins/visit'),
            ]);
            expect(loads.map((res) => res.status)).toEqual([200, 200]);
            expect(loads.map((res) => res.body.amount).sort()).toEqual([0, 1]);
            expect(await balance()).toBe(1);
        });

        it('does not count as activity for the streak', async () => {
            await agent.post('/api/coins/visit');
            const wallet = await agent.get('/api/coins');
            expect(wallet.body.streak).toMatchObject({
                days: 0,
                done_today: false,
            });
        });

        it('needs a signed-in user', async () => {
            const res = await request(app).post('/api/coins/visit');
            expect([401, 403]).toContain(res.status);
        });
    });
});
