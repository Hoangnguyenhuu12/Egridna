'use strict';

const { Op } = require('sequelize');
const {
    sequelize,
    Reward,
    CoinTransaction,
    Task,
    RecurringCompletion,
} = require('../../models');
const { NotFoundError, ValidationError } = require('../../shared/errors');
const coins = require('./coins');
const { SHIELD_COST, getStreak } = require('./streak');
const moment = require('moment-timezone');
const {
    getSafeTimezone,
    getTodayBoundsInUTC,
} = require('../../utils/timezone-utils');

function serializeReward(reward) {
    return {
        uid: reward.uid,
        name: reward.name,
        description: reward.description,
        cost: reward.cost,
        icon: reward.icon,
        is_target: Boolean(reward.is_target) && !reward.archived_at,
        archived: Boolean(reward.archived_at),
        created_at: reward.created_at,
        updated_at: reward.updated_at,
    };
}

function parseCost(value) {
    const cost = Number(value);
    if (!Number.isInteger(cost) || cost < 1 || cost > 100000) {
        throw new ValidationError(
            'cost must be a whole number between 1 and 100000'
        );
    }
    return cost;
}

function parseName(value) {
    const name = typeof value === 'string' ? value.trim() : '';
    if (!name || name.length > 120) {
        throw new ValidationError('name must be 1 to 120 characters');
    }
    return name;
}

function parseIcon(value) {
    if (value === undefined || value === null || value === '') return null;
    const icon = String(value).trim();
    if (icon.length > 16) throw new ValidationError('icon is too long');
    return icon;
}

async function findOwned(userId, uid, transaction) {
    const reward = await Reward.findOne({
        where: { uid, user_id: userId },
        transaction,
    });
    if (!reward) throw new NotFoundError('Reward not found');
    return reward;
}

// Serialize purchases and refunds per user so two quick taps can't both spend
// the same coins or give them back twice.
async function lockWallet(userId, transaction) {
    await sequelize.query('SELECT pg_advisory_xact_lock(:key1, :key2)', {
        replacements: { key1: 4729, key2: userId },
        transaction,
    });
}

// How many days in a row, ending today, the app was opened. `days` holds
// YYYY-MM-DD strings in the user's zone.
function loginRun(days, today) {
    const opened = new Set(days);
    let run = 0;
    const cursor = moment.utc(today);
    while (opened.has(cursor.format('YYYY-MM-DD'))) {
        run += 1;
        cursor.subtract(1, 'day');
    }
    return run;
}

// The bonus earned on reaching `run` days, if that is a milestone, and the
// next milestone after it.
function loginBonusFor(run) {
    const hit = coins.LOGIN_BONUSES.find(([days]) => days === run);
    const next = coins.LOGIN_BONUSES.find(([days]) => days > run);
    return {
        bonus: hit ? { days: hit[0], coins: hit[1] } : null,
        next: next ? { days: next[0], coins: next[1] } : null,
    };
}

const rewardsService = {
    async getWallet(userId, timezone) {
        const zone = getSafeTimezone(timezone);
        const day = getTodayBoundsInUTC(zone);
        const [balance, today, daily, streak, lifetimeEarned, target] =
            await Promise.all([
                coins.getBalance(userId),
                coins.getSummarySince(userId, day.start),
                coins.getDailyProgress(userId, day),
                getStreak(userId, zone),
                coins.getLifetimeEarned(userId),
                Reward.findOne({
                    where: {
                        user_id: userId,
                        is_target: true,
                        archived_at: { [Op.is]: null },
                    },
                }),
            ]);
        return {
            balance,
            today,
            daily,
            streak,
            target: target ? serializeReward(target) : null,
            lifetime_earned: lifetimeEarned,
            level: coins.levelFor(Math.max(0, lifetimeEarned)),
            defaults: {
                low: coins.DEFAULT_COINS_BY_PRIORITY[0],
                medium: coins.DEFAULT_COINS_BY_PRIORITY[1],
                high: coins.DEFAULT_COINS_BY_PRIORITY[2],
                project: coins.PROJECT_COINS,
                goal: coins.GOAL_COINS,
            },
        };
    },

    // Opens the day's gift: once a day, after enough things are done.
    async claimDailyGift(userId, timezone) {
        const day = getTodayBoundsInUTC(getSafeTimezone(timezone));
        return sequelize.transaction(async (transaction) => {
            await lockWallet(userId, transaction);
            const daily = await coins.getDailyProgress(userId, day, {
                transaction,
            });
            if (daily.claimed) {
                throw new ValidationError("Today's gift is already open");
            }
            if (daily.done < daily.goal) {
                throw new ValidationError(
                    `Not yet: ${daily.done} of ${daily.goal} done today`
                );
            }
            await CoinTransaction.create(
                {
                    user_id: userId,
                    kind: coins.KIND.DAILY_GIFT,
                    amount: daily.gift,
                },
                { transaction }
            );
            return {
                amount: daily.gift,
                balance: await coins.getBalance(userId, { transaction }),
            };
        });
    },

    // The first time the app is opened on a day: LOGIN_DAY_COINS, plus a bonus
    // on day 7, 14 and 30 of a run. Later calls that day change nothing, so
    // the app can call this on every load.
    async recordVisit(userId, timezone) {
        const zone = getSafeTimezone(timezone);
        const day = getTodayBoundsInUTC(zone);
        const today = moment.tz(zone).format('YYYY-MM-DD');
        return sequelize.transaction(async (transaction) => {
            await lockWallet(userId, transaction);
            const already = await CoinTransaction.count({
                where: {
                    user_id: userId,
                    kind: coins.KIND.LOGIN_DAY,
                    created_at: { [Op.gte]: day.start },
                },
                transaction,
            });
            if (already === 0) {
                await CoinTransaction.create(
                    {
                        user_id: userId,
                        kind: coins.KIND.LOGIN_DAY,
                        amount: coins.LOGIN_DAY_COINS,
                    },
                    { transaction }
                );
            }
            const rows = await sequelize.query(
                `SELECT DISTINCT to_char(created_at AT TIME ZONE :zone, 'YYYY-MM-DD') AS day
                 FROM coin_transactions
                 WHERE user_id = :userId AND kind = :kind
                 ORDER BY day DESC
                 LIMIT 400`,
                {
                    replacements: {
                        zone,
                        userId,
                        kind: coins.KIND.LOGIN_DAY,
                    },
                    type: sequelize.QueryTypes.SELECT,
                    transaction,
                }
            );
            const run = loginRun(
                rows.map((row) => row.day),
                today
            );
            const { bonus, next } = loginBonusFor(run);
            const earnedBonus = already === 0 && bonus ? bonus : null;
            if (earnedBonus) {
                await CoinTransaction.create(
                    {
                        user_id: userId,
                        kind: coins.KIND.LOGIN_STREAK,
                        amount: earnedBonus.coins,
                        label: String(earnedBonus.days),
                    },
                    { transaction }
                );
            }
            return {
                first_today: already === 0,
                amount:
                    already === 0
                        ? coins.LOGIN_DAY_COINS + (earnedBonus?.coins || 0)
                        : 0,
                day_coins: coins.LOGIN_DAY_COINS,
                bonus: earnedBonus,
                run,
                next,
                balance: await coins.getBalance(userId, { transaction }),
            };
        });
    },

    // Buys a shield that keeps the streak through one missed day.
    async buyShield(userId, timezone) {
        const zone = getSafeTimezone(timezone);
        return sequelize.transaction(async (transaction) => {
            await lockWallet(userId, transaction);
            const streak = await getStreak(userId, zone, { transaction });
            if (streak.shields >= streak.shield_max) {
                throw new ValidationError(
                    `You already have ${streak.shield_max} shields`
                );
            }
            const balance = await coins.getBalance(userId, { transaction });
            if (balance < SHIELD_COST) {
                throw new ValidationError(
                    `Not enough coins: ${balance} of ${SHIELD_COST}`
                );
            }
            await CoinTransaction.create(
                {
                    user_id: userId,
                    kind: coins.KIND.SHIELD_BOUGHT,
                    amount: -SHIELD_COST,
                },
                { transaction }
            );
            return {
                shields: streak.shields + 1,
                balance: balance - SHIELD_COST,
            };
        });
    },

    async getHistory(userId, query = {}) {
        return coins.getHistory(userId, {
            limit: query.limit,
            before: query.before ? Number(query.before) : undefined,
        });
    },

    async list(userId, { includeArchived = false } = {}) {
        const where = { user_id: userId };
        if (!includeArchived) where.archived_at = { [Op.is]: null };
        const rewards = await Reward.findAll({
            where,
            order: [
                ['cost', 'ASC'],
                ['id', 'ASC'],
            ],
        });
        return rewards.map(serializeReward);
    },

    async create(userId, data = {}) {
        const reward = await Reward.create({
            user_id: userId,
            name: parseName(data.name),
            description: data.description || null,
            cost: parseCost(data.cost),
            icon: parseIcon(data.icon),
        });
        return serializeReward(reward);
    },

    async update(userId, uid, data = {}) {
        const reward = await findOwned(userId, uid);
        const updates = {};
        if (data.name !== undefined) updates.name = parseName(data.name);
        if (data.description !== undefined)
            updates.description = data.description || null;
        if (data.cost !== undefined) updates.cost = parseCost(data.cost);
        if (data.icon !== undefined) updates.icon = parseIcon(data.icon);
        if (data.archived !== undefined)
            updates.archived_at = data.archived ? new Date() : null;
        if (data.is_target !== undefined)
            updates.is_target = Boolean(data.is_target);
        if (updates.archived_at) updates.is_target = false;
        await sequelize.transaction(async (transaction) => {
            if (updates.is_target) {
                // One target at a time.
                await Reward.update(
                    { is_target: false },
                    { where: { user_id: userId }, transaction }
                );
            }
            await reward.update(updates, { transaction });
        });
        return serializeReward(reward);
    },

    // Rewards that were bought stay in history, so delete archives them.
    async remove(userId, uid) {
        const reward = await findOwned(userId, uid);
        const bought = await CoinTransaction.count({
            where: { reward_id: reward.id },
        });
        if (bought > 0) {
            await reward.update({ archived_at: new Date(), is_target: false });
            return { archived: true };
        }
        await reward.destroy();
        return { deleted: true };
    },

    async redeem(userId, uid) {
        return sequelize.transaction(async (transaction) => {
            const reward = await findOwned(userId, uid, transaction);
            if (reward.archived_at) {
                throw new ValidationError('This reward is archived');
            }
            await lockWallet(userId, transaction);
            const balance = await coins.getBalance(userId, { transaction });
            if (balance < reward.cost) {
                throw new ValidationError(
                    `Not enough coins: ${balance} of ${reward.cost}`
                );
            }
            const purchase = await CoinTransaction.create(
                {
                    user_id: userId,
                    reward_id: reward.id,
                    kind: coins.KIND.REWARD_REDEEMED,
                    amount: -reward.cost,
                    label: reward.name,
                },
                { transaction }
            );
            return {
                reward: serializeReward(reward),
                balance: balance - reward.cost,
                transaction_uid: purchase.uid,
            };
        });
    },

    // Gives back the coins of a purchase made by mistake, once, within a day.
    async refund(userId, transactionUid) {
        return sequelize.transaction(async (transaction) => {
            await lockWallet(userId, transaction);
            const purchase = await CoinTransaction.findOne({
                where: {
                    uid: transactionUid,
                    user_id: userId,
                    kind: coins.KIND.REWARD_REDEEMED,
                },
                transaction,
            });
            if (!purchase) throw new NotFoundError('Purchase not found');
            if (!coins.canStillRefund(purchase)) {
                throw new ValidationError(
                    'A purchase can be undone within 24 hours'
                );
            }
            const already = await CoinTransaction.count({
                where: { refund_of_id: purchase.id },
                transaction,
            });
            if (already > 0) {
                throw new ValidationError('This purchase is already undone');
            }
            await CoinTransaction.create(
                {
                    user_id: userId,
                    reward_id: purchase.reward_id,
                    refund_of_id: purchase.id,
                    kind: coins.KIND.REWARD_REFUNDED,
                    amount: -purchase.amount,
                    label: purchase.label,
                },
                { transaction }
            );
            return { balance: await coins.getBalance(userId, { transaction }) };
        });
    },

    // Egridna: takes back a task finished or a habit checked in by
    // mistake. The task opens again (or the check-in goes away), the coins
    // go back, and the history rows for it are removed, as if it never
    // happened.
    async undoEntry(userId, transactionUid) {
        const row = await CoinTransaction.findOne({
            where: { uid: transactionUid, user_id: userId },
            include: [
                {
                    model: Task,
                    as: 'Task',
                    attributes: ['id', 'uid', 'status', 'habit_mode'],
                    required: false,
                },
            ],
        });
        if (!row) throw new NotFoundError('History entry not found');
        const live = new Set();
        if (row.kind === coins.KIND.CHECKIN && row.completion_id) {
            const completion = await RecurringCompletion.findByPk(
                row.completion_id
            );
            if (completion) live.add(completion.id);
        }
        if (!coins.canUndo(row, live)) {
            throw new ValidationError('This entry cannot be undone');
        }

        // The change itself first, through the same code as the app, so
        // every other effect (habit streaks, the Today page) follows it.
        if (row.kind === coins.KIND.TASK_DONE) {
            const task = await Task.findOne({
                where: { id: row.task_id, user_id: userId },
            });
            if (!task) throw new NotFoundError('Task not found');
            task.status = Task.STATUS.NOT_STARTED;
            task.completed_at = null;
            await task.save();
            await CoinTransaction.destroy({
                where: {
                    user_id: userId,
                    task_id: task.id,
                    kind: [coins.KIND.TASK_DONE, coins.KIND.TASK_UNDONE],
                },
            });
        } else {
            const habitsService = require('../habits/service');
            await habitsService.deleteCompletion(
                userId,
                row.Task.uid,
                row.completion_id
            );
            await CoinTransaction.destroy({
                where: { user_id: userId, completion_id: row.completion_id },
            });
        }
        return { balance: await coins.getBalance(userId) };
    },
};

module.exports = rewardsService;
module.exports.loginRun = loginRun;
module.exports.loginBonusFor = loginBonusFor;
