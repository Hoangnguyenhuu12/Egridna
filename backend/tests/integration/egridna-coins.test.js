const request = require('supertest');
const app = require('../../app');
const {
    CoinTransaction,
    Goal,
    RecurringCompletion,
    Task,
} = require('../../models');
const coins = require('../../modules/rewards/coins');
const { createTestUser } = require('../helpers/testUtils');

// Hooks credit coins after the transaction commits, so give them a tick.
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('Egridna coins and rewards', () => {
    let user, agent;

    beforeEach(async () => {
        user = await createTestUser({ email: 'coins@example.com' });
        agent = request.agent(app);
        await agent.post('/api/login').send({
            email: 'coins@example.com',
            password: 'password123',
        });
    });

    const balance = async () => {
        await settle();
        const res = await agent.get('/api/coins');
        expect(res.status).toBe(200);
        return res.body.balance;
    };

    const createTask = async (body) => {
        const res = await agent.post('/api/task').send(body);
        expect(res.status).toBe(201);
        return res.body;
    };

    const setStatus = (uid, status) =>
        agent.patch(`/api/task/${uid}`).send({ status });

    it('starts at zero with the default coins per priority', async () => {
        const res = await agent.get('/api/coins');
        expect(res.body).toMatchObject({
            balance: 0,
            today: { earned: 0, spent: 0 },
        });
        expect(res.body.defaults).toEqual({
            low: 5,
            medium: 10,
            high: 20,
            project: 50,
            goal: 200,
        });
    });

    it('credits a finished task once and takes it back when reopened', async () => {
        const task = await createTask({
            name: 'Viết báo cáo',
            priority: 'high',
        });
        expect(await balance()).toBe(0);

        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(20);

        // Saving it as done again earns nothing more.
        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(20);

        await setStatus(task.uid, 'not_started');
        expect(await balance()).toBe(0);

        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(20);

        const history = await agent.get('/api/coins/history');
        expect(history.body.transactions.map((t) => t.amount)).toEqual([
            20, -20, 20,
        ]);
        expect(history.body.transactions[0].label).toBe('Viết báo cáo');
    });

    it('credits a completed project once and takes it back when reopened', async () => {
        const created = await agent
            .post('/api/project')
            .send({ name: 'Canon' });
        expect(created.status).toBe(201);
        const setProject = (status) =>
            agent.patch(`/api/project/${created.body.uid}`).send({ status });
        expect(await balance()).toBe(0);

        await setProject('done');
        expect(await balance()).toBe(50);
        await setProject('done');
        expect(await balance()).toBe(50);
        await setProject('in_progress');
        expect(await balance()).toBe(0);
        await setProject('done');
        expect(await balance()).toBe(50);

        // The coins stay when the finished project is deleted.
        await agent.delete(`/api/project/${created.body.uid}`);
        expect(await balance()).toBe(50);
    });

    it('credits an achieved goal and takes it back when reopened', async () => {
        const user_id = user.id;
        const goal = await Goal.create({ user_id, title: 'Giảm 5 kg' });
        expect(await balance()).toBe(0);
        await goal.update({ status: 'achieved' });
        expect(await balance()).toBe(200);
        await goal.update({ title: 'Giảm 6 kg' });
        expect(await balance()).toBe(200);
        await goal.update({ status: 'active' });
        expect(await balance()).toBe(0);

        const { body } = await agent.get('/api/coins/history');
        expect(body.transactions.map((t) => t.kind)).toEqual([
            'goal_reopened',
            'goal_achieved',
        ]);
    });

    it('uses the coins set on the task over the default', async () => {
        const task = await createTask({ name: 'Bơi 2km', reward_coins: 35 });
        expect(task.reward_coins).toBe(35);
        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(35);
    });

    it('credits a task created already done', async () => {
        await createTask({ name: 'Đã xong', status: 'done', priority: 'low' });
        expect(await balance()).toBe(5);
    });

    it('rejects coins outside 0 to 1000', async () => {
        const res = await agent
            .post('/api/task')
            .send({ name: 'Quá nhiều', reward_coins: 5000 });
        expect(res.status).toBe(400);
    });

    it('credits each habit check-in and reverses a deleted one', async () => {
        const res = await agent.post('/api/habits').send({ name: 'Tập piano' });
        expect(res.status).toBe(201);
        const habit = res.body.habit;
        // Habits are created at low priority, worth 5 coins a check-in.

        await agent.post(`/api/habits/${habit.uid}/complete`).send({});
        expect(await balance()).toBe(5);

        const completion = await RecurringCompletion.findOne({
            where: { task_id: habit.id },
        });
        const del = await agent.delete(
            `/api/habits/${habit.uid}/completions/${completion.id}`
        );
        expect(del.status).toBeLessThan(300);
        expect(await balance()).toBe(0);
    });

    it('gives nothing for a slip on a quit habit', async () => {
        const res = await agent
            .post('/api/habits')
            .send({ name: 'Bỏ đường', habit_polarity: 'quit' });
        await agent.post(`/api/habits/${res.body.habit.uid}/complete`).send({});
        expect(await balance()).toBe(0);
    });

    it('adds a streak bonus when a habit reaches 3 days in a row', async () => {
        const res = await agent.post('/api/habits').send({ name: 'Chạy bộ' });
        const habit = res.body.habit;
        const day = 86400000;
        await Task.update(
            { created_at: new Date(Date.now() - 3 * day) },
            { where: { id: habit.id } }
        );
        for (const daysAgo of [2, 1]) {
            const at = new Date(Date.now() - daysAgo * day);
            await RecurringCompletion.create({
                task_id: habit.id,
                completed_at: at,
                original_due_date: at,
            });
        }
        expect(await balance()).toBe(10);

        await agent.post(`/api/habits/${habit.uid}/complete`).send({});
        // 5 for the check-in and 5 for reaching a 3-day streak.
        expect(await balance()).toBe(20);
        const bonus = await CoinTransaction.findOne({
            where: { user_id: user.id, kind: 'streak_bonus' },
        });
        expect(bonus.label).toBe('Chạy bộ 🔥3');

        const today = await RecurringCompletion.findOne({
            where: { task_id: habit.id },
            order: [['completed_at', 'DESC']],
        });
        await agent.delete(`/api/habits/${habit.uid}/completions/${today.id}`);
        expect(await balance()).toBe(10);
    });

    it('levels up every 100 more coins than the last level', () => {
        expect(coins.levelFor(0)).toEqual({
            level: 1,
            current: 0,
            needed: 100,
        });
        expect(coins.levelFor(99).level).toBe(1);
        expect(coins.levelFor(100)).toEqual({
            level: 2,
            current: 0,
            needed: 200,
        });
        expect(coins.levelFor(350)).toEqual({
            level: 3,
            current: 50,
            needed: 300,
        });
    });

    it('keeps the level when coins are spent', async () => {
        const reward = await agent
            .post('/api/rewards')
            .send({ name: 'Kem', cost: 10 });
        const task = await createTask({ name: 'Task', priority: 'high' });
        await setStatus(task.uid, 'done');
        await settle();
        await agent.post(`/api/rewards/${reward.body.reward.uid}/redeem`);
        const wallet = await agent.get('/api/coins');
        expect(wallet.body.balance).toBe(10);
        expect(wallet.body.lifetime_earned).toBe(20);
        expect(wallet.body.level).toEqual({
            level: 1,
            current: 20,
            needed: 100,
        });
    });

    it('picks the highest streak milestone crossed', () => {
        expect(coins.streakMilestoneCrossed(2, 3)).toEqual({
            days: 3,
            bonus: 5,
        });
        expect(coins.streakMilestoneCrossed(3, 4)).toBeNull();
        expect(coins.streakMilestoneCrossed(6, 7)).toEqual({
            days: 7,
            bonus: 15,
        });
        expect(coins.streakMilestoneCrossed(0, 30)).toEqual({
            days: 30,
            bonus: 60,
        });
    });

    describe('rewards shop', () => {
        const createReward = async (body) => {
            const res = await agent.post('/api/rewards').send(body);
            expect(res.status).toBe(201);
            return res.body.reward;
        };

        it('creates, edits and lists rewards by cost', async () => {
            await createReward({ name: 'Trà sữa', cost: 50, icon: '🧋' });
            const film = await createReward({ name: 'Xem phim', cost: 30 });
            const edit = await agent
                .patch(`/api/rewards/${film.uid}`)
                .send({ cost: 80 });
            expect(edit.status).toBe(200);
            const list = await agent.get('/api/rewards');
            expect(list.body.rewards.map((r) => r.name)).toEqual([
                'Trà sữa',
                'Xem phim',
            ]);
        });

        it('rejects a bad cost or empty name', async () => {
            expect(
                (await agent.post('/api/rewards').send({ name: 'X', cost: 0 }))
                    .status
            ).toBe(400);
            expect(
                (await agent.post('/api/rewards').send({ name: ' ', cost: 5 }))
                    .status
            ).toBe(400);
        });

        it('redeems only with enough coins', async () => {
            const reward = await createReward({ name: 'Trà sữa', cost: 15 });
            let res = await agent.post(`/api/rewards/${reward.uid}/redeem`);
            expect(res.status).toBe(400);

            const task = await createTask({ name: 'Task', priority: 'high' });
            await setStatus(task.uid, 'done');
            await settle();

            res = await agent.post(`/api/rewards/${reward.uid}/redeem`);
            expect(res.status).toBe(200);
            expect(res.body.balance).toBe(5);

            const wallet = await agent.get('/api/coins');
            expect(wallet.body.today).toEqual({ earned: 20, spent: 15 });
        });

        it('archives a redeemed reward instead of deleting it', async () => {
            const reward = await createReward({ name: 'Ngủ nướng', cost: 5 });
            const task = await createTask({ name: 'Task', priority: 'low' });
            await setStatus(task.uid, 'done');
            await settle();
            await agent.post(`/api/rewards/${reward.uid}/redeem`);

            await agent.delete(`/api/rewards/${reward.uid}`);
            expect((await agent.get('/api/rewards')).body.rewards).toEqual([]);
            const archived = await agent.get('/api/rewards?archived=true');
            expect(archived.body.rewards).toHaveLength(1);
            expect(
                await CoinTransaction.count({ where: { user_id: user.id } })
            ).toBe(2);
        });

        it("hides another user's rewards", async () => {
            const reward = await createReward({ name: 'Của tôi', cost: 5 });
            await createTestUser({ email: 'other@example.com' });
            const other = request.agent(app);
            await other.post('/api/login').send({
                email: 'other@example.com',
                password: 'password123',
            });
            expect((await other.get('/api/rewards')).body.rewards).toEqual([]);
            const res = await other.post(`/api/rewards/${reward.uid}/redeem`);
            expect(res.status).toBe(404);
        });
    });
});
