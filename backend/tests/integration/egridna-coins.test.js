const request = require('supertest');
const app = require('../../app');
const {
    CoinTransaction,
    Goal,
    RecurringCompletion,
    Task,
    sequelize,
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
            low: 1,
            medium: 3,
            high: 5,
            project: 10,
            goal: 30,
        });
    });

    it('credits a finished task once and takes it back when reopened', async () => {
        const task = await createTask({
            name: 'Viết báo cáo',
            priority: 'high',
        });
        expect(await balance()).toBe(0);

        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(5);

        // Saving it as done again earns nothing more.
        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(5);

        await setStatus(task.uid, 'not_started');
        expect(await balance()).toBe(0);

        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(5);

        const history = await agent.get('/api/coins/history');
        expect(history.body.transactions.map((t) => t.amount)).toEqual([
            5, -5, 5,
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
        expect(await balance()).toBe(10);
        await setProject('done');
        expect(await balance()).toBe(10);
        await setProject('in_progress');
        expect(await balance()).toBe(0);
        await setProject('done');
        expect(await balance()).toBe(10);

        // The coins stay when the finished project is deleted.
        await agent.delete(`/api/project/${created.body.uid}`);
        expect(await balance()).toBe(10);
    });

    it('credits an achieved goal and takes it back when reopened', async () => {
        const user_id = user.id;
        const goal = await Goal.create({ user_id, title: 'Giảm 5 kg' });
        expect(await balance()).toBe(0);
        await goal.update({ status: 'achieved' });
        expect(await balance()).toBe(30);
        await goal.update({ title: 'Giảm 6 kg' });
        expect(await balance()).toBe(30);
        await goal.update({ status: 'active' });
        expect(await balance()).toBe(0);

        const { body } = await agent.get('/api/coins/history');
        expect(body.transactions.map((t) => t.kind)).toEqual([
            'goal_reopened',
            'goal_achieved',
        ]);
    });

    it('uses the coins set on the task over the default', async () => {
        const task = await createTask({ name: 'Bơi 2km', reward_coins: 4 });
        expect(task.reward_coins).toBe(4);
        await setStatus(task.uid, 'done');
        expect(await balance()).toBe(4);
    });

    it('credits a task created already done', async () => {
        await createTask({ name: 'Đã xong', status: 'done', priority: 'low' });
        expect(await balance()).toBe(1);
    });

    it('rejects coins outside 0 to 5', async () => {
        const res = await agent
            .post('/api/task')
            .send({ name: 'Quá nhiều', reward_coins: 6 });
        expect(res.status).toBe(400);
    });

    it('credits each habit check-in and reverses a deleted one', async () => {
        const res = await agent.post('/api/habits').send({ name: 'Tập piano' });
        expect(res.status).toBe(201);
        const habit = res.body.habit;
        // Habits are created at low priority, worth 1 coin a check-in.

        await agent.post(`/api/habits/${habit.uid}/complete`).send({});
        expect(await balance()).toBe(1);

        const completion = await RecurringCompletion.findOne({
            where: { task_id: habit.id },
        });
        const del = await agent.delete(
            `/api/habits/${habit.uid}/completions/${completion.id}`
        );
        expect(del.status).toBeLessThan(300);
        expect(await balance()).toBe(0);
    });

    it('uses the coins set on a habit and caps old task amounts', async () => {
        const res = await agent
            .post('/api/habits')
            .send({ name: 'Gym', reward_coins: 3 });
        expect(res.body.habit.reward_coins).toBe(3);
        await agent.post(`/api/habits/${res.body.habit.uid}/complete`).send({});
        expect(await balance()).toBe(3);
        const tooMany = await agent
            .post('/api/habits')
            .send({ name: 'Bơi', reward_coins: 6 });
        expect(tooMany.status).toBe(400);

        expect(coins.coinsForTask({ reward_coins: 35 })).toBe(5);
    });

    it('renames ready-made items when the language changes, not own names', async () => {
        const tea = await agent
            .post('/api/rewards')
            .send({ name: 'Trà sữa', cost: 20 });
        const own = await agent
            .post('/api/rewards')
            .send({ name: 'Trà sữa với Lan', cost: 30 });
        const task = await createTask({ name: 'Dọn giường' });
        const names = async () => {
            const { body } = await agent.get('/api/rewards');
            return body.rewards.map((r) => r.name);
        };

        const toEnglish = await agent
            .patch('/api/profile')
            .send({ language: 'en' });
        expect(toEnglish.body.renamed_items).toBe(2);
        expect(toEnglish.body.language).toBe('en');
        expect(await names()).toEqual(['Milk tea', 'Trà sữa với Lan']);
        expect((await Task.findOne({ where: { uid: task.uid } })).name).toBe(
            'Make the bed'
        );

        await agent.patch('/api/profile').send({ language: 'vi' });
        expect(await names()).toEqual(['Trà sữa', 'Trà sữa với Lan']);
        expect([tea.status, own.status]).toEqual([201, 201]);

        const again = await agent
            .patch('/api/profile')
            .send({ language: 'vi' });
        expect(again.body.renamed_items).toBeUndefined();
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
        expect(await balance()).toBe(2);

        await agent.post(`/api/habits/${habit.uid}/complete`).send({});
        // 1 for the check-in and 1 for reaching a 3-day streak.
        expect(await balance()).toBe(4);
        const bonus = await CoinTransaction.findOne({
            where: { user_id: user.id, kind: 'streak_bonus' },
        });
        expect(bonus.label).toBe('Chạy bộ 🔥3');

        const today = await RecurringCompletion.findOne({
            where: { task_id: habit.id },
            order: [['completed_at', 'DESC']],
        });
        await agent.delete(`/api/habits/${habit.uid}/completions/${today.id}`);
        expect(await balance()).toBe(2);
    });

    describe('daily gift', () => {
        const daily = async () => {
            await settle();
            return (await agent.get('/api/coins')).body.daily;
        };
        const finish = async (name) => {
            const task = await createTask({ name, priority: 'low' });
            await setStatus(task.uid, 'done');
            return task;
        };

        const createHabit = async (body) => {
            const res = await agent.post('/api/habits').send(body);
            expect(res.status).toBe(201);
            return res.body.habit;
        };

        it('opens once, after three things are done', async () => {
            expect(await daily()).toEqual({
                done: 0,
                goal: 3,
                gift: 5,
                claimed: false,
            });
            const first = await finish('a');
            await finish('b');
            expect((await agent.post('/api/coins/gift')).status).toBe(400);

            // A habit checked in twice is still one thing.
            const habit = await createHabit({
                name: 'Uống nước',

                priority: 'low',
            });
            await agent.post(`/api/habits/${habit.uid}/complete`).send({});
            await agent.post(`/api/habits/${habit.uid}/complete`).send({});
            expect((await daily()).done).toBe(3);

            const before = await balance();
            const opened = await agent.post('/api/coins/gift');
            expect(opened.status).toBe(200);
            expect(opened.body).toEqual({ amount: 5, balance: before + 5 });
            expect(await daily()).toMatchObject({ claimed: true });

            // Reopening and finishing a task again gives no second gift.
            await setStatus(first.uid, 'not_started');
            expect((await daily()).done).toBe(2);
            await setStatus(first.uid, 'done');
            expect((await agent.post('/api/coins/gift')).status).toBe(400);
            expect(await balance()).toBe(before + 5);
        });

        it('gives one gift for two taps at once', async () => {
            for (const name of ['a', 'b', 'c']) await finish(name);
            const before = await balance();
            const taps = await Promise.all([
                agent.post('/api/coins/gift'),
                agent.post('/api/coins/gift'),
            ]);
            expect(taps.map((res) => res.status).sort()).toEqual([200, 400]);
            expect(await balance()).toBe(before + 5);
        });

        it("counts neither yesterday's work nor a slip", async () => {
            const old = await finish('old');
            await Task.update(
                { completed_at: new Date(Date.now() - 48 * 3600 * 1000) },
                { where: { uid: old.uid } }
            );
            const quit = await createHabit({
                name: 'Không hút thuốc',

                habit_polarity: 'quit',
            });
            await agent.post(`/api/habits/${quit.uid}/complete`).send({});
            expect((await daily()).done).toBe(0);
        });
    });

    describe('streak and shields', () => {
        const day = 86400000;
        const streak = async () => {
            await settle();
            return (await agent.get('/api/coins')).body.streak;
        };
        const finishedAgo = async (daysAgo) => {
            const task = await createTask({ name: 'x', priority: 'low' });
            await setStatus(task.uid, 'done');
            await Task.update(
                { completed_at: new Date(Date.now() - daysAgo * day) },
                { where: { uid: task.uid } }
            );
            return task;
        };
        const earn = (amount) =>
            CoinTransaction.create({
                user_id: user.id,
                kind: 'adjustment',
                amount,
            });

        it('counts days with a task or a check-in, not skips or slips', async () => {
            expect(await streak()).toEqual({
                days: 0,
                done_today: false,
                shields: 0,
                saved_yesterday: false,
                shield_max: 2,
                shield_cost: 10,
                shield_every: 7,
            });
            await finishedAgo(2);
            const { habit } = (
                await agent.post('/api/habits').send({ name: 'Đi bộ' })
            ).body;
            const at = new Date(Date.now() - day);
            const checkIn = await RecurringCompletion.create({
                task_id: habit.id,
                completed_at: at,
                original_due_date: at,
            });
            expect(await streak()).toMatchObject({
                days: 2,
                done_today: false,
            });

            const quit = (
                await agent
                    .post('/api/habits')
                    .send({ name: 'Cai', habit_polarity: 'quit' })
            ).body.habit;
            await agent.post(`/api/habits/${quit.uid}/complete`).send({});
            expect((await streak()).done_today).toBe(false);

            await RecurringCompletion.update(
                { skipped: true },
                { where: { id: checkIn.id } }
            );
            expect((await streak()).days).toBe(0);
        });

        it('survives deleting a finished task', async () => {
            const kept = await finishedAgo(0);
            await agent.delete(`/api/task/${kept.uid}`);
            expect((await streak()).days).toBe(1);
        });

        it('drops a day when its task is reopened', async () => {
            const task = await finishedAgo(0);
            expect((await streak()).days).toBe(1);
            await setStatus(task.uid, 'not_started');
            expect((await streak()).days).toBe(0);
        });

        it('sells up to 2 shields, as spending, and they cannot be refunded', async () => {
            expect((await agent.post('/api/coins/shield')).status).toBe(400);
            await earn(35);
            const bought = await agent.post('/api/coins/shield');
            expect(bought.status).toBe(200);
            expect(bought.body).toEqual({ shields: 1, balance: 25 });
            await agent.post('/api/coins/shield');
            expect((await agent.post('/api/coins/shield')).status).toBe(400);

            const wallet = (await agent.get('/api/coins')).body;
            expect(wallet).toMatchObject({
                balance: 15,
                today: { spent: 20 },
                lifetime_earned: 35,
            });
            expect(wallet.streak.shields).toBe(2);
            const row = await CoinTransaction.findOne({
                where: { user_id: user.id, kind: 'shield_bought' },
            });
            const undo = await agent.post(`/api/coins/${row.uid}/refund`);
            expect(undo.status).toBe(404);
        });

        it('does not spend twice on two taps with coins for one', async () => {
            await earn(10);
            const taps = await Promise.all([
                agent.post('/api/coins/shield'),
                agent.post('/api/coins/shield'),
            ]);
            expect(taps.map((res) => res.status).sort()).toEqual([200, 400]);
            expect(await balance()).toBe(0);
        });
    });

    it('levels up every 25 more coins than the last level', () => {
        expect(coins.levelFor(0)).toEqual({
            level: 1,
            current: 0,
            needed: 25,
        });
        expect(coins.levelFor(24).level).toBe(1);
        expect(coins.levelFor(25)).toEqual({
            level: 2,
            current: 0,
            needed: 50,
        });
        expect(coins.levelFor(85)).toEqual({
            level: 3,
            current: 10,
            needed: 75,
        });
    });

    it('keeps the level when coins are spent', async () => {
        const reward = await agent
            .post('/api/rewards')
            .send({ name: 'Kem', cost: 2 });
        const task = await createTask({ name: 'Task', priority: 'high' });
        await setStatus(task.uid, 'done');
        await settle();
        await agent.post(`/api/rewards/${reward.body.reward.uid}/redeem`);
        const wallet = await agent.get('/api/coins');
        expect(wallet.body.balance).toBe(3);
        expect(wallet.body.lifetime_earned).toBe(5);
        expect(wallet.body.level).toEqual({
            level: 1,
            current: 5,
            needed: 25,
        });
    });

    it('picks the highest streak milestone crossed', () => {
        expect(coins.streakMilestoneCrossed(2, 3)).toEqual({
            days: 3,
            bonus: 1,
        });
        expect(coins.streakMilestoneCrossed(3, 4)).toBeNull();
        expect(coins.streakMilestoneCrossed(6, 7)).toEqual({
            days: 7,
            bonus: 3,
        });
        expect(coins.streakMilestoneCrossed(0, 30)).toEqual({
            days: 30,
            bonus: 10,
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
            const reward = await createReward({ name: 'Trà sữa', cost: 3 });
            let res = await agent.post(`/api/rewards/${reward.uid}/redeem`);
            expect(res.status).toBe(400);

            const task = await createTask({ name: 'Task', priority: 'high' });
            await setStatus(task.uid, 'done');
            await settle();

            res = await agent.post(`/api/rewards/${reward.uid}/redeem`);
            expect(res.status).toBe(200);
            expect(res.body.balance).toBe(2);

            const wallet = await agent.get('/api/coins');
            expect(wallet.body.today).toEqual({ earned: 5, spent: 3 });
        });

        it('undoes a purchase once and leaves the level alone', async () => {
            const reward = await createReward({ name: 'Trà sữa', cost: 3 });
            const task = await createTask({ name: 'Task', priority: 'high' });
            await setStatus(task.uid, 'done');
            await settle();
            const bought = await agent.post(
                `/api/rewards/${reward.uid}/redeem`
            );
            const uid = bought.body.transaction_uid;
            let history = await agent.get('/api/coins/history');
            expect(history.body.transactions[0]).toMatchObject({
                uid,
                refundable: true,
            });

            const undo = await agent.post(`/api/coins/${uid}/refund`);
            expect(undo.status).toBe(200);
            expect(undo.body.balance).toBe(5);
            const wallet = await agent.get('/api/coins');
            expect(wallet.body.today).toEqual({ earned: 5, spent: 0 });
            expect(wallet.body.lifetime_earned).toBe(5);

            expect((await agent.post(`/api/coins/${uid}/refund`)).status).toBe(
                400
            );
            history = await agent.get('/api/coins/history');
            expect(
                history.body.transactions.some((row) => row.refundable)
            ).toBe(false);
        });

        it('refunds only own purchases from the last day', async () => {
            const reward = await createReward({ name: 'Trà sữa', cost: 5 });
            const task = await createTask({ name: 'Task', priority: 'high' });
            await setStatus(task.uid, 'done');
            await settle();
            const earned = await CoinTransaction.findOne({
                where: { user_id: user.id },
            });
            expect(
                (await agent.post(`/api/coins/${earned.uid}/refund`)).status
            ).toBe(404);

            const bought = await agent.post(
                `/api/rewards/${reward.uid}/redeem`
            );
            const uid = bought.body.transaction_uid;
            await createTestUser({ email: 'other@example.com' });
            const other = request.agent(app);
            await other.post('/api/login').send({
                email: 'other@example.com',
                password: 'password123',
            });
            expect((await other.post(`/api/coins/${uid}/refund`)).status).toBe(
                404
            );

            await sequelize.query(
                'UPDATE coin_transactions SET created_at = :at WHERE uid = :uid',
                {
                    replacements: {
                        at: new Date(Date.now() - 25 * 60 * 60 * 1000),
                        uid,
                    },
                }
            );
            expect((await agent.post(`/api/coins/${uid}/refund`)).status).toBe(
                400
            );
        });

        it('keeps one target reward and drops it when removed', async () => {
            const tea = await createReward({ name: 'Trà sữa', cost: 100 });
            const film = await createReward({ name: 'Xem phim', cost: 300 });
            const pin = (reward, is_target) =>
                agent.patch(`/api/rewards/${reward.uid}`).send({ is_target });
            const target = async () =>
                (await agent.get('/api/coins')).body.target;

            expect(await target()).toBeNull();
            await pin(tea, true);
            await pin(film, true);
            expect(await target()).toMatchObject({ uid: film.uid, cost: 300 });
            const list = await agent.get('/api/rewards');
            expect(
                list.body.rewards.filter((row) => row.is_target)
            ).toHaveLength(1);
            await agent.delete(`/api/rewards/${film.uid}`);
            expect(await target()).toBeNull();
        });

        it('archives a redeemed reward instead of deleting it', async () => {
            const reward = await createReward({ name: 'Ngủ nướng', cost: 1 });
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
