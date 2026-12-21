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
// - Finishing DAILY_GOAL things in a day lets the user open one gift that day.
// - Opening the app earns LOGIN_DAY_COINS once a day; reaching day 7, 14 and
//   30 of opening it every day in a row earns a bonus on top.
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
const { SHIELD_KIND } = require('./streak');

// Coins for a task when it has no reward_coins of its own: low, medium, high.
// The scale stops at 5: 1 for brushing teeth, 2-3 for homework, 5 for a
// deadline or an exam.
const DEFAULT_COINS_BY_PRIORITY = [1, 3, 5];
const MAX_TASK_COINS = 5;

// Level n needs this many more coins than level n - 1, times n.
const LEVEL_STEP = 25;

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
    REWARD_REFUNDED: 'reward_refunded',
    DAILY_GIFT: 'daily_gift',
    LOGIN_DAY: 'login_day',
    LOGIN_STREAK: 'login_streak',
    SHIELD_BOUGHT: SHIELD_KIND,
    ADJUSTMENT: 'adjustment',
};

// Buying a reward or a streak shield, and undoing a reward purchase: spending,
// never earnings.
const SPENDING_KINDS = [
    KIND.REWARD_REDEEMED,
    KIND.REWARD_REFUNDED,
    KIND.SHIELD_BOUGHT,
];

// How long a purchase can be undone.
const REFUND_WINDOW_MS = 24 * 60 * 60 * 1000;

// The gift for finishing this many tasks or habits in one day.
const DAILY_GOAL = 3;
const DAILY_GIFT_COINS = 5;

// Opening the app: once a day, and a bonus on these days of a run without a
// missed day. A missed day starts the run again from day 1.
const LOGIN_DAY_COINS = 1;
const LOGIN_BONUSES = [
    [7, 3],
    [14, 3],
    [30, 5],
];

const PROJECT_COINS = 10;
const GOAL_COINS = 30;

// Streak length (in the habit's periods: days for a daily habit) to bonus.
const STREAK_BONUSES = [
    [3, 1],
    [7, 3],
    [14, 5],
    [30, 10],
    [60, 15],
    [100, 20],
    [365, 50],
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
        // Tasks saved under the old 0 to 1000 scale are capped too.
        return Math.min(
            MAX_TASK_COINS,
            Math.max(0, Number(task.reward_coins) || 0)
        );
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
        if (SPENDING_KINDS.includes(row.kind)) spent += -total;
        else earned += total;
    }
    // Undoing yesterday's purchase today must not show as negative spending.
    return { earned, spent: Math.max(0, spent) };
}

// What the user finished between two Dates, and whether that day's gift is
// taken. A habit counts once a day however many times it is checked in, and a
// slip on a quit habit does not count.
async function getDailyProgress(userId, { start, end }, { transaction } = {}) {
    const during = { [Op.between]: [start, end] };
    // One at a time: a transaction has a single connection.
    const tasks = await Task.findAll({
        attributes: ['habit_mode', 'recurrence_type', 'recurring_parent_id'],
        where: {
            user_id: userId,
            status: Task.STATUS.DONE,
            completed_at: during,
        },
        raw: true,
        transaction,
    });
    const checkedIn = await RecurringCompletion.findAll({
        attributes: ['task_id'],
        where: { completed_at: during, skipped: { [Op.not]: true } },
        include: [
            {
                model: Task,
                as: 'Task',
                attributes: [],
                required: true,
                where: {
                    user_id: userId,
                    habit_polarity: { [Op.ne]: 'quit' },
                },
            },
        ],
        raw: true,
        transaction,
    });
    const gifts = await CoinTransaction.count({
        where: {
            user_id: userId,
            kind: KIND.DAILY_GIFT,
            created_at: { [Op.gte]: start },
        },
        transaction,
    });
    return {
        done:
            tasks.filter((task) => !earnsPerCheckIn(task)).length +
            new Set(checkedIn.map((row) => row.task_id)).size,
        goal: DAILY_GOAL,
        gift: DAILY_GIFT_COINS,
        claimed: gifts > 0,
    };
}

// Coins earned over all time, before spending: what the level is based on.
async function getLifetimeEarned(userId) {
    return netFor({
        user_id: userId,
        kind: { [Op.notIn]: SPENDING_KINDS },
    });
}

// Levels start at 0, 25, 75, 150, 250, ... coins.
function levelFor(earned) {
    let level = 1;
    let floor = 0;
    while (earned >= floor + level * LEVEL_STEP) {
        floor += level * LEVEL_STEP;
        level += 1;
    }
    return { level, current: earned - floor, needed: level * LEVEL_STEP };
}

function canStillRefund(row) {
    return (
        row.kind === KIND.REWARD_REDEEMED &&
        Date.now() - new Date(row.created_at).getTime() < REFUND_WINDOW_MS
    );
}

// Egridna: a task finished or a habit checked in by mistake can be taken
// back from the history. A finished one-off task is undoable while it is
// still done; a habit check-in while it still exists. Recurring tasks are
// left out: their next date has already moved on.
function canUndo(row, liveCompletions) {
    if (row.kind === KIND.TASK_DONE) {
        return row.Task?.status === Task.STATUS.DONE;
    }
    if (row.kind === KIND.CHECKIN) {
        return (
            !!row.Task?.habit_mode &&
            !!row.completion_id &&
            liveCompletions.has(row.completion_id)
        );
    }
    return false;
}

async function stillCheckedIn(rows) {
    const ids = rows
        .filter((row) => row.kind === KIND.CHECKIN && row.completion_id)
        .map((row) => row.completion_id);
    if (ids.length === 0) return new Set();
    const found = await RecurringCompletion.findAll({
        attributes: ['id'],
        where: { id: ids },
        raw: true,
    });
    return new Set(found.map((row) => row.id));
}

async function getHistory(userId, { limit = 50, before } = {}) {
    const where = { user_id: userId };
    if (before) where.id = { [Op.lt]: before };
    const rows = await CoinTransaction.findAll({
        where,
        order: [['id', 'DESC']],
        limit: Math.min(Math.max(Number(limit) || 50, 1), 200),
        include: [
            {
                model: Task,
                as: 'Task',
                attributes: ['uid', 'status', 'habit_mode'],
                required: false,
            },
        ],
    });
    const liveCompletions = await stillCheckedIn(rows);
    const purchases = rows.filter((row) => canStillRefund(row));
    const refunded = new Set(
        purchases.length === 0
            ? []
            : (
                  await CoinTransaction.findAll({
                      attributes: ['refund_of_id'],
                      where: {
                          user_id: userId,
                          refund_of_id: purchases.map((row) => row.id),
                      },
                      raw: true,
                  })
              ).map((row) => row.refund_of_id)
    );
    return rows.map((row) => ({
        refundable: canStillRefund(row) && !refunded.has(row.id),
        undoable: canUndo(row, liveCompletions),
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
    MAX_TASK_COINS,
    PROJECT_COINS,
    GOAL_COINS,
    DAILY_GIFT_COINS,
    LOGIN_DAY_COINS,
    LOGIN_BONUSES,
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
    getDailyProgress,
    getLifetimeEarned,
    levelFor,
    canStillRefund,
    canUndo,
    getHistory,
};
