const {
    Task,
    RecurringCompletion,
    Reward,
    CoinTransaction,
} = require('../../models');
const {
    exportUserData,
    importUserData,
} = require('../../services/userDataTransfer');
const coins = require('../../modules/rewards/coins');
const coinHooks = require('../../modules/rewards/hooks');
const { createTestUser } = require('../helpers/testUtils');

// The coin hooks run after the import commits and are not awaited.
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

coinHooks.register();

describe('Backup of coins and rewards', () => {
    it('brings the balance, prices and history to another account', async () => {
        const source = await createTestUser({ email: 'coins-a@example.com' });
        const target = await createTestUser({ email: 'coins-b@example.com' });

        const done = await Task.create({
            name: 'Essay',
            user_id: source.id,
            reward_coins: 4,
            status: Task.STATUS.DONE,
        });
        const habit = await Task.create({
            name: 'Piano',
            user_id: source.id,
            habit_mode: true,
            reward_coins: 2,
        });
        await RecurringCompletion.create({
            task_id: habit.id,
            completed_at: new Date(),
            original_due_date: new Date(),
        });
        const reward = await Reward.create({
            name: 'Snack',
            cost: 3,
            user_id: source.id,
        });
        await Reward.create({
            name: 'Movie',
            cost: 80,
            user_id: source.id,
            is_target: true,
        });
        await CoinTransaction.create({
            user_id: source.id,
            reward_id: reward.id,
            kind: 'reward_redeemed',
            amount: -3,
            label: 'Snack',
        });
        // Finished before coins existed: never paid, and not paid on restore.
        const old = await Task.create({ name: 'Old', user_id: source.id });
        await Task.update(
            { status: Task.STATUS.DONE },
            { where: { id: old.id } }
        );
        await settle();
        const balance = await coins.getBalance(source.id);
        expect(balance).toBe(3);

        // The target already has a reward by that name.
        await Reward.create({ name: 'Snack', cost: 9, user_id: target.id });

        const backup = JSON.parse(
            JSON.stringify(await exportUserData(source.id))
        );
        await importUserData(target.id, backup, { merge: true });
        await settle();

        expect(await coins.getBalance(target.id)).toBe(balance);
        const essay = await Task.findOne({
            where: { user_id: target.id, name: done.name },
        });
        expect(essay.reward_coins).toBe(4);
        const rewards = await Reward.findAll({
            where: { user_id: target.id },
            order: [['name', 'ASC']],
        });
        expect(rewards.map((r) => [r.name, r.cost, r.is_target])).toEqual([
            ['Movie', 80, true],
            ['Snack', 9, false],
        ]);

        // Undoing the check-in still takes its coins back.
        const piano = await Task.findOne({
            where: { user_id: target.id, name: 'Piano' },
        });
        const checkIn = await RecurringCompletion.findOne({
            where: { task_id: piano.id },
        });
        await checkIn.destroy();
        await settle();
        expect(await coins.getBalance(target.id)).toBe(balance - 2);
    });

    it('adds nothing when the same backup is restored again', async () => {
        const user = await createTestUser({ email: 'coins-c@example.com' });
        await Task.create({
            name: 'Essay',
            user_id: user.id,
            status: Task.STATUS.DONE,
        });
        await settle();
        const before = await CoinTransaction.count();
        const backup = JSON.parse(
            JSON.stringify(await exportUserData(user.id))
        );
        await importUserData(user.id, backup, { merge: true });
        await settle();
        expect(await CoinTransaction.count()).toBe(before);
    });
});
