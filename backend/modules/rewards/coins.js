'use strict';

// Egridna coin ledger. Every change to a balance is a row in
// coin_transactions; the balance is their sum.
//
// Where coins come from:
// - A one-off task that becomes done earns its coins; leaving done takes them
//   back. Recurring tasks and habits never stay done, so they earn per
//   check-in instead: each recurring_completions row that is not a skip.
// - A habit check-in that lifts its streak to a milestone (3, 7, 14, 30, 60,
//   100 or 365 periods) also earns a streak bonus.
// - Completing a project or achieving a goal earns a fixed amount; reopening
//   it takes the coins back.
// - Deleting a check-in takes its coins back, bonus included.
// Every sync is idempotent: it looks at what the ledger already holds for the
// task or check-in and writes only the difference.

const { fn, col, Op } = require('sequelize');
const {
    sequelize,
    CoinTransaction,
    RecurringCompletion,
    Task,
} = require('../../models');
const { logError } = require('../../services/logService');

// Coins for a task when it has no reward_coins of its own: low, medium, high.
const DEFAULT_COINS_BY_PRIORITY = [5, 10, 20];

const KIND = {
    TASK_DONE: 'task_done',
    TASK_UNDONE: 'task_undone',
    CHECKIN: 'checkin',
    CHECKIN_UNDONE: 'checkin_undone',
    STREAK_BONUS: 'streak_bonus',
    PROJECT_DONE: 'project_done',
    PROJECT_UNDONE: 'project_undone',
    GOAL_ACHIEVED: 'goal_achieved',
    GOAL_REOPENED: 'goal_reopened',
    REWARD_REDEEMED: 'reward_redeemed',
    ADJUSTMENT: 'adjustment',
};

const PROJECT_COINS = 50;
const GOAL_COINS = 200;

// Streak length (in the habit's periods: days for a daily habit) to bonus.
const STREAK_BONUSES = [
    [3, 5],
    [7, 15],
    [14, 30],
    [30, 60],
    [60, 120],
    [100, 200],
    [365, 500],
];

// The highest milestone a check-in crossed, going from `before` to `after`.
function streakMilestoneCrossed(before, after) {
    let crossed = null;
    for (const [days, bonus] of STREAK_BONUSES) {
        if (before < days && after >= days) crossed = { days, bonus };
    }
    return crossed;
}

function coinsForTask(task) {
    if (!task) return 0;
    if (task.reward_coins !== null && task.reward_coins !== undefined) {
        return Math.max(0, Number(task.reward_coins) || 0);
    }
    const priority = Number.isInteger(task.priority) ? task.priority : 0;
    return DEFAULT_COINS_BY_PRIORITY[priority] ?? DEFAULT_COINS_BY_PRIORITY[0];
}

// Recurring tasks and habits earn per check-in, not on status.
function earnsPerCheckIn(task) {
    return Boolean(
        task.habit_mode ||
        (task.recurrence_type && task.recurrence_type !== 'none') ||
        task.recurring_parent_id
    );
}

async function netFor(where, transaction) {
    const total = await CoinTransaction.sum('amount', { where, transaction });
    return Number(total) || 0;
}

// Runs `work` in a savepoint of the caller's transaction, or a transaction of
// its own, and never lets a ledger failure break the task write around it.
async function safely(options, label, work) {
    try {
        if (options?.transaction) {
            return await sequelize.transaction(
                { transaction: options.transaction },
                work
            );
        }
        return await sequelize.transaction(work);
    } catch (error) {
        logError(`[coins] ${label} failed:`, error);
        return null;
    }
}

// Brings the ledger in line with a one-off task's status.
async function syncTaskCompletion(task, options = {}) {
    if (!task || !task.id || earnsPerCheckIn(task)) return null;
    const isDone = task.status === Task.STATUS.DONE;

    return safely(options, `sync task ${task.id}`, async (transaction) => {
        const net = await netFor(
            { task_id: task.id, kind: [KIND.TASK_DONE, KIND.TASK_UNDONE] },
            transaction
        );

        if (isDone && net <= 0) {
            const amount = coinsForTask(task);
            if (amount === 0) return null;
            return CoinTransaction.create(
                {
                    user_id: task.user_id,
                    task_id: task.id,
                    kind: KIND.TASK_DONE,
                    amount,
                    label: task.name,
                },
                { transaction }
            );
        }
        if (!isDone && net > 0) {
            return CoinTransaction.create(
                {
                    user_id: task.user_id,
                    task_id: task.id,
                    kind: KIND.TASK_UNDONE,
                    amount: -net,
                    label: task.name,
                },
                { transaction }
            );
        }
        return null;
    });
}

// Brings the ledger in line with whether a project or goal is finished.
// `ref` is the ledger column that points at it.
async function syncOutcome(
    { ref, id, userId, label, finished, amount, earnedKind, undoneKind },
    options
) {
    return safely(options, `sync ${ref} ${id}`, async (transaction) => {
        const net = await netFor({ [ref]: id }, transaction);
        if (finished === net > 0) return null;
        return CoinTransaction.create(
            {
                user_id: userId,
                [ref]: id,
                kind: finished ? earnedKind : undoneKind,
                amount: finished ? amount : -net,
                label,
            },
            { transaction }
        );
    });
}

async function syncProjectCompletion(project, options = {}) {
    if (!project?.id) return null;
    return syncOutcome(
        {
            ref: 'project_id',
            id: project.id,
            userId: project.user_id,
            label: project.name,
            finished: project.status === 'done',
            amount: PROJECT_COINS,
            earnedKind: KIND.PROJECT_DONE,
            undoneKind: KIND.PROJECT_UNDONE,
        },
        options
    );
}

async function syncGoalAchievement(goal, options = {}) {
    if (!goal?.id) return null;
    return syncOutcome(
        {
            ref: 'goal_id',
            id: goal.id,
            userId: goal.user_id,
            label: goal.title,
            finished: goal.status === 'achieved',
            amount: GOAL_COINS,
            earnedKind: KIND.GOAL_ACHIEVED,
            undoneKind: KIND.GOAL_REOPENED,
        },
        options
    );
}

async function onCheckInCreated(completion, options = {}) {
    if (!completion || completion.skipped) return null;

    return safely(options, `check-in ${completion.id}`, async (transaction) => {
        const task = await Task.findByPk(completion.task_id, {
            attributes: [
                'id',
                'user_id',
                'name',
                'priority',
                'reward_coins',
                'habit_mode',
                'habit_polarity',
            ],
            transaction,
        });
        // A check-in on a quit habit records a slip, which earns nothing.
        if (!task || task.habit_polarity === 'quit') return null;

        const already = await netFor(
            { completion_id: completion.id },
            transaction
        );
        if (already !== 0) return null;

        const amount = coinsForTask(task);
        const earned =
            amount === 0
                ? null
                : await CoinTransaction.create(
                      {
                          user_id: task.user_id,
                          task_id: task.id,
                          completion_id: completion.id,
                          kind: KIND.CHECKIN,
                          amount,
                          label: task.name,
                      },
                      { transaction }
                  );
        if (task.habit_mode) {
            await creditStreakBonus(task, completion, transaction);
        }
        return earned;
    });
}

// Compares the habit's streak with and without this check-in.
async function creditStreakBonus(task, completion, transaction) {
    // Loaded lazily: the habits module requires the models this file uses.
    const habitService = require('../habits/habitService');
    const engine = require('../habits/habitEngine');
    const full = await Task.findByPk(task.id, { transaction });
    if (!full) return null;
    const ctx = await habitService.getUserContext(task.user_id);
    const entries = await RecurringCompletion.findAll({
        where: { task_id: task.id },
        order: [['completed_at', 'ASC']],
        transaction,
    });
    const after = engine.evaluate(full, entries, ctx).currentStreak;
    const before = engine.evaluate(
        full,
        entries.filter((entry) => entry.id !== completion.id),
        ctx
    ).currentStreak;
    const milestone = streakMilestoneCrossed(before, after);
    if (!milestone) return null;
    return CoinTransaction.create(
        {
            user_id: task.user_id,
            task_id: task.id,
            completion_id: completion.id,
            kind: KIND.STREAK_BONUS,
            amount: milestone.bonus,
            label: `${task.name} 🔥${milestone.days}`,
        },
        { transaction }
    );
}

async function onCheckInDestroyed(completion, options = {}) {
    if (!completion || completion.skipped) return null;

    return safely(
        options,
        `undo check-in ${completion.id}`,
        async (transaction) => {
            const net = await netFor(
                { completion_id: completion.id },
                transaction
            );
            if (net <= 0) return null;
            const earned = await CoinTransaction.findOne({
                where: { completion_id: completion.id },
                order: [['id', 'ASC']],
                transaction,
            });
            return CoinTransaction.create(
                {
                    user_id: earned.user_id,
                    task_id: earned.task_id,
                    completion_id: completion.id,
                    kind: KIND.CHECKIN_UNDONE,
                    amount: -net,
                    label: earned.label,
                },
                { transaction }
            );
        }
    );
}

async function getBalance(userId, { transaction } = {}) {
    return netFor({ user_id: userId }, transaction);
}

// Coins earned and spent since `since` (a Date), for the Today board.
async function getSummarySince(userId, since) {
    const rows = await CoinTransaction.findAll({
        attributes: [
            [fn('COALESCE', fn('SUM', col('amount')), 0), 'total'],
            'kind',
        ],
        where: { user_id: userId, created_at: { [Op.gte]: since } },
        group: ['kind'],
        raw: true,
    });
    let earned = 0;
    let spent = 0;
    for (const row of rows) {
        const total = Number(row.total) || 0;
        if (row.kind === KIND.REWARD_REDEEMED) spent += -total;
        else earned += total;
    }
    return { earned, spent };
}

// Coins earned over all time, before spending: what the level is based on.
async function getLifetimeEarned(userId) {
    return netFor({
        user_id: userId,
        kind: { [Op.ne]: KIND.REWARD_REDEEMED },
    });
}

// Level n needs 100 more coins than level n - 1: 0, 100, 300, 600, ...
function levelFor(earned) {
    let level = 1;
    let floor = 0;
    while (earned >= floor + level * 100) {
        floor += level * 100;
        level += 1;
    }
    return { level, current: earned - floor, needed: level * 100 };
}

async function getHistory(userId, { limit = 50, before } = {}) {
    const where = { user_id: userId };
    if (before) where.id = { [Op.lt]: before };
    const rows = await CoinTransaction.findAll({
        where,
        order: [['id', 'DESC']],
        limit: Math.min(Math.max(Number(limit) || 50, 1), 200),
        include: [
            { model: Task, as: 'Task', attributes: ['uid'], required: false },
        ],
    });
    return rows.map((row) => ({
        uid: row.uid,
        amount: row.amount,
        kind: row.kind,
        label: row.label,
        task_uid: row.Task?.uid || null,
        created_at: row.created_at,
        id: row.id,
    }));
}

module.exports = {
    KIND,
    DEFAULT_COINS_BY_PRIORITY,
    PROJECT_COINS,
    GOAL_COINS,
    STREAK_BONUSES,
    streakMilestoneCrossed,
    coinsForTask,
    earnsPerCheckIn,
    syncTaskCompletion,
    syncProjectCompletion,
    syncGoalAchievement,
    onCheckInCreated,
    onCheckInDestroyed,
    getBalance,
    getSummarySince,
    getLifetimeEarned,
    levelFor,
    getHistory,
};
