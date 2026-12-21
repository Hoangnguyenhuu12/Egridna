'use strict';

// Egridna: one streak for the whole app. A day counts when at least one task
// or habit is finished in it. A shield keeps the streak through a missed day:
// one comes free with every SHIELD_EVERY days, more are bought with coins.
//
// Nothing is stored but the purchases, which are rows in the coin ledger. The
// streak and the shields left are worked out from the history every time, so
// undoing a task or a check-in corrects them too.

const moment = require('moment-timezone');
const { sequelize, Task } = require('../../models');

const SHIELD_KIND = 'shield_bought';
const SHIELD_COST = 10;
const SHIELD_MAX = 2;
const SHIELD_EVERY = 7;

// Walks the calendar from the first day something was finished to today.
// `activeDays` and `boughtDays` hold YYYY-MM-DD strings; `boughtDays` has one
// entry per purchase.
function walkStreak({ activeDays, boughtDays = [], today }) {
    const active = new Set(activeDays.filter((day) => day <= today));
    const bought = {};
    for (const day of boughtDays) bought[day] = (bought[day] || 0) + 1;

    const first = [...active, ...Object.keys(bought)].sort()[0];
    let days = 0;
    let shields = 0;
    let savedYesterday = false;
    const yesterday = moment.utc(today).subtract(1, 'day').format('YYYY-MM-DD');

    if (first) {
        const cursor = moment.utc(first);
        for (
            let day = first;
            day <= today;
            day = cursor.add(1, 'day').format('YYYY-MM-DD')
        ) {
            shields = Math.min(SHIELD_MAX, shields + (bought[day] || 0));
            if (active.has(day)) {
                days += 1;
                if (days % SHIELD_EVERY === 0) {
                    shields = Math.min(SHIELD_MAX, shields + 1);
                }
            } else if (day !== today && days > 0) {
                // Today is not over yet, so it cannot be missed.
                if (shields > 0) {
                    shields -= 1;
                    if (day === yesterday) savedYesterday = true;
                } else {
                    days = 0;
                }
            }
        }
    }
    return {
        days,
        done_today: active.has(today),
        shields,
        saved_yesterday: savedYesterday,
    };
}

async function getStreak(userId, timezone, { transaction } = {}) {
    // Finished tasks, check-ins that are neither skipped nor a slip on a quit
    // habit, and coins earned by tasks that were deleted since: clearing out
    // old tasks must not break a streak.
    const rows = await sequelize.query(
        `SELECT DISTINCT kind, to_char(happened_at AT TIME ZONE :timezone, 'YYYY-MM-DD') AS day, ref
         FROM (
             SELECT 'active' AS kind, completed_at AS happened_at, 0 AS ref
             FROM tasks
             WHERE user_id = :userId AND status = :done
               AND completed_at IS NOT NULL
               AND habit_mode IS NOT TRUE
               AND recurring_parent_id IS NULL
               AND COALESCE(recurrence_type, 'none') = 'none'
             UNION ALL
             SELECT 'active', c.completed_at, 0
             FROM recurring_completions c
             JOIN tasks t ON t.id = c.task_id
             WHERE t.user_id = :userId AND c.skipped IS NOT TRUE
               AND t.habit_polarity IS DISTINCT FROM 'quit'
             UNION ALL
             SELECT 'active', MAX(created_at) FILTER (WHERE amount > 0), 0
             FROM coin_transactions
             WHERE user_id = :userId AND task_id IS NULL
               AND kind IN ('task_done', 'task_undone', 'checkin', 'checkin_undone')
             GROUP BY label, completion_id,
                      CASE WHEN completion_id IS NULL
                           THEN (created_at AT TIME ZONE :timezone)::date END
             HAVING SUM(amount) > 0
             UNION ALL
             SELECT 'bought', created_at, id
             FROM coin_transactions
             WHERE user_id = :userId AND kind = :shieldKind
         ) AS events`,
        {
            replacements: {
                userId,
                timezone,
                done: Task.STATUS.DONE,
                shieldKind: SHIELD_KIND,
            },
            type: sequelize.QueryTypes.SELECT,
            transaction,
        }
    );
    const daysOf = (kind) =>
        rows.filter((row) => row.kind === kind).map((row) => row.day);
    return {
        ...walkStreak({
            activeDays: daysOf('active'),
            boughtDays: daysOf('bought'),
            today: moment.tz(timezone).format('YYYY-MM-DD'),
        }),
        shield_max: SHIELD_MAX,
        shield_cost: SHIELD_COST,
        shield_every: SHIELD_EVERY,
    };
}

module.exports = { SHIELD_KIND, SHIELD_COST, walkStreak, getStreak };
