'use strict';

// Model hooks catch every path that writes a task or a check-in one at a
// time: the web app, the API, MCP, the inbox and Telegram. Bulk
// Task.update() calls do not run them (same as the webhooks module).

const { Task, RecurringCompletion } = require('../../models');
const coins = require('./coins');

function afterCommit(options, fn) {
    if (options?.transaction) {
        options.transaction.afterCommit(() => fn());
        return undefined;
    }
    return fn();
}

// The ledger write runs after the task's own transaction commits, so a
// rolled-back task change never earns coins.
function onTaskCreate(task, options) {
    if (task.status !== Task.STATUS.DONE) return undefined;
    return afterCommit(options, () => coins.syncTaskCompletion(task));
}

function onTaskUpdate(task, options) {
    const changed = task.changed() || [];
    if (!changed.includes('status')) return undefined;
    return afterCommit(options, () => coins.syncTaskCompletion(task));
}

function onCheckInCreate(completion, options) {
    return afterCommit(options, () => coins.onCheckInCreated(completion));
}

function onCheckInDestroy(completion, options) {
    return afterCommit(options, () => coins.onCheckInDestroyed(completion));
}

let registered = false;

function register() {
    if (registered) return;
    registered = true;
    Task.addHook('afterCreate', 'egridnaCoins', onTaskCreate);
    Task.addHook('afterUpdate', 'egridnaCoins', onTaskUpdate);
    RecurringCompletion.addHook('afterCreate', 'egridnaCoins', onCheckInCreate);
    RecurringCompletion.addHook(
        'afterDestroy',
        'egridnaCoins',
        onCheckInDestroy
    );
}

module.exports = { register };
