'use strict';

// Egridna coin ledger. Every change to a balance is a row in
// coin_transactions; the balance is their sum.
//
// Where coins come from:
// - A one-off task that becomes done earns its coins; leaving done takes them
//   back. Recurring tasks and habits never stay done, so they earn per
//   check-in instead: each recurring_completions row that is not a skip.
// - Deleting a check-in takes its coins back.
// Every sync is idempotent: it looks at what the ledger already holds for the
// task or check-in and writes only the difference.

const { fn, col, Op } = require('sequelize');
const { sequelize, CoinTransaction, Task } = require('../../models');
const { logError } = require('../../services/logService');

// Coins for a task when it has no reward_coins of its own: low, medium, high.
const DEFAULT_COINS_BY_PRIORITY = [5, 10, 20];

const KIND = {
    TASK_DONE: 'task_done',
    TASK_UNDONE: 'task_undone',
    CHECKIN: 'checkin',
    CHECKIN_UNDONE: 'checkin_undone',
    REWARD_REDEEMED: 'reward_redeemed',
    ADJUSTMENT: 'adjustment',
};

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

async function onCheckInCreated(completion, options = {}) {
    if (!completion || completion.skipped) return null;

    return safely(
        options,
        `check-in ${completion.id}`,
        async (transaction) => {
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
            if (amount === 0) return null;
            return CoinTransaction.create(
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
        }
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
                where: { completion_id: completion.id, kind: KIND.CHECKIN },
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
    coinsForTask,
    earnsPerCheckIn,
    syncTaskCompletion,
    onCheckInCreated,
    onCheckInDestroyed,
    getBalance,
    getSummarySince,
    getHistory,
};
