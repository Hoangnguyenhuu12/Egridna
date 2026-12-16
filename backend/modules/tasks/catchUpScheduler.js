const { getConfig } = require('../../config/config');

// Egridna: scheduled jobs for hosts with no long-running process (Vercel).
// node-cron needs a process that stays up; here every job remembers when it
// last ran, and runDueJobs() runs each job whose cron time has passed since
// then. It is called shortly after requests (at most once a minute) and by
// the daily Vercel Cron call to /api/internal/cron, so reminders and
// repeating tasks catch up whenever the app is used.

const SETTING_KEY = 'egridna:scheduler:last-runs';
const MAX_LOOKBACK_MS = 2 * 24 * 60 * 60 * 1000;
const MIN_GAP_MS = 60 * 1000;

const JOBS = [
    'daily',
    'weekdays',
    'weekly',
    '1h',
    '2h',
    '4h',
    '8h',
    '12h',
    'cleanup_tokens',
    'deferred_tasks',
    'due_tasks',
    'due_projects',
    'task_reminders',
    'habit_reminders',
    'account_lifecycle',
    'webhook_deliveries',
    'webhook_summaries',
    'guest_cleanup',
];

const isEnabled = () =>
    Boolean(getConfig().serverless) ||
    process.env.EGRIDNA_CATCH_UP_SCHEDULER === 'true';

const fieldMatches = (field, value) =>
    field.split(',').some((part) => {
        const [range, stepText] = part.split('/');
        const step = stepText ? parseInt(stepText, 10) : 1;
        let low;
        let high;
        if (range === '*') {
            low = 0;
            high = Infinity;
        } else if (range.includes('-')) {
            [low, high] = range.split('-').map((n) => parseInt(n, 10));
        } else {
            low = parseInt(range, 10);
            high = stepText ? Infinity : low;
        }
        if (value < low || value > high) return false;
        return (value - (range === '*' ? 0 : low)) % step === 0;
    });

// Five-field cron expression, read in UTC like the node-cron jobs.
const cronMatches = (expression, date) => {
    const [minute, hour, day, month, weekday] = expression.split(/\s+/);
    return (
        fieldMatches(minute, date.getUTCMinutes()) &&
        fieldMatches(hour, date.getUTCHours()) &&
        fieldMatches(day, date.getUTCDate()) &&
        fieldMatches(month, date.getUTCMonth() + 1) &&
        fieldMatches(weekday, date.getUTCDay())
    );
};

// True when the expression fires at some whole minute in (from, to].
const firedBetween = (expression, from, to) => {
    const start = Math.max(from.getTime(), to.getTime() - MAX_LOOKBACK_MS);
    let t = Math.floor(start / 60000) * 60000 + 60000;
    for (; t <= to.getTime(); t += 60000) {
        if (cronMatches(expression, new Date(t))) return true;
    }
    return false;
};

const expressionFor = (job) =>
    job === 'guest_cleanup'
        ? '0 * * * *'
        : require('./taskScheduler').getCronExpression(job);

const runOne = async (job) => {
    if (job === 'guest_cleanup') {
        const guest = require('../guest');
        await guest.service.cleanupIdleGuests();
        return;
    }
    await require('./taskScheduler').runJob(job);
};

async function readLastRuns(Setting) {
    const row = await Setting.findOne({ where: { key: SETTING_KEY } });
    if (!row) return {};
    try {
        return JSON.parse(row.value) || {};
    } catch {
        return {};
    }
}

async function runDueJobs({ now = new Date() } = {}) {
    const { withJobLock } = require('../../services/jobLock');
    const { Setting } = require('../../models');
    const outcome = await withJobLock(
        'egridna-catch-up-scheduler',
        async () => {
            const last = await readLastRuns(Setting);
            const ran = [];
            for (const job of JOBS) {
                const previous = last[job] ? new Date(last[job]) : null;
                if (
                    previous &&
                    firedBetween(expressionFor(job), previous, now)
                ) {
                    try {
                        await runOne(job);
                        ran.push(job);
                    } catch (error) {
                        console.error(`Scheduled job ${job} failed:`, error);
                    }
                }
                // A job seen for the first time starts counting from now
                // rather than running everything it never ran.
                last[job] = now.toISOString();
            }
            const value = JSON.stringify(last);
            const [row, created] = await Setting.findOrCreate({
                where: { key: SETTING_KEY },
                defaults: { value },
            });
            if (!created) await row.update({ value });
            return ran;
        }
    );
    return outcome.ran ? outcome.result : [];
}

let lastStarted = 0;

// After a request: start a catch-up run at most once a minute per instance.
const maybeRunDueJobs = () => {
    if (!isEnabled()) return null;
    const nowMs = Date.now();
    if (nowMs - lastStarted < MIN_GAP_MS) return null;
    lastStarted = nowMs;
    return runDueJobs().catch((error) =>
        console.error('Catch-up scheduler failed:', error)
    );
};

module.exports = {
    isEnabled,
    runDueJobs,
    maybeRunDueJobs,
    cronMatches,
    firedBetween,
    JOBS,
    SETTING_KEY,
};
