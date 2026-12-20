'use strict';

const moment = require('moment-timezone');
const { Project, Task, sequelize } = require('../../models');
const { ValidationError } = require('../../shared/errors');
const entitlements = require('../../services/entitlementsService');
const { uid: generateUid } = require('../../utils/uid');
const { validateName } = require('./utils/validation');
const {
    processDueDateForStorage,
    startDateTimeToUTC,
    dueDateTimeToUTC,
    getSafeTimezone,
} = require('../../utils/timezone-utils');

// Egridna: the ready-made templates. The frontend owns their words (they are
// translated there) and sends the tasks with days counted from one date, the
// day of the trip, exam or party; this side turns the days into dates in the
// person's timezone and writes it all at once.
const MAX_TASKS = 60;
const MAX_DAYS = 90;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function readTask(raw) {
    const name =
        raw && typeof raw.name === 'string'
            ? raw.name.trim().slice(0, 255)
            : '';
    if (!name) throw new ValidationError('Task name is required');
    if (!Number.isInteger(raw.day) || Math.abs(raw.day) > MAX_DAYS) {
        throw new ValidationError('Task day is not valid');
    }
    const time = raw.time ?? null;
    const minutes = raw.minutes ?? null;
    if (time !== null && !TIME.test(time)) {
        throw new ValidationError('Task time must be in HH:mm format');
    }
    if (
        minutes !== null &&
        (!Number.isInteger(minutes) || minutes < 5 || minutes > 720)
    ) {
        throw new ValidationError('Task minutes must be between 5 and 720');
    }
    const note =
        typeof raw.note === 'string' ? raw.note.trim().slice(0, 2000) : '';
    return { name, day: raw.day, time, minutes, note: note || null };
}

// A task with a time is due when it starts: that is the time lists show, and
// the one to be there for. One without is due on its day, or today when that
// day has already gone by.
function datesFor(task, date, today, timezone) {
    const day = moment
        .utc(date, 'YYYY-MM-DD')
        .add(task.day, 'day')
        .format('YYYY-MM-DD');
    if (!task.time) {
        return {
            due_date: processDueDateForStorage(
                day < today && date >= today ? today : day,
                timezone
            ),
        };
    }
    return {
        due_date: dueDateTimeToUTC(day, task.time, timezone),
        due_has_time: true,
    };
}

async function startProject(user, body = {}) {
    const name = validateName(body.name);
    const date = typeof body.date === 'string' ? body.date : '';
    if (!moment(date, 'YYYY-MM-DD', true).isValid()) {
        throw new ValidationError('Date must be in YYYY-MM-DD format');
    }
    if (!Array.isArray(body.tasks) || !body.tasks.length) {
        throw new ValidationError('Tasks are required');
    }
    if (body.tasks.length > MAX_TASKS) {
        throw new ValidationError('Too many tasks');
    }
    const tasks = body.tasks.map(readTask);
    const description =
        typeof body.description === 'string'
            ? body.description.trim().slice(0, 2000)
            : '';

    await entitlements.assertCanCreate(user.id, 'project');
    await entitlements.assertCanCreate(user.id, 'task', tasks.length);

    const timezone = getSafeTimezone(user.timezone);
    const today = moment.tz(timezone).format('YYYY-MM-DD');
    const lastDay = moment
        .utc(date, 'YYYY-MM-DD')
        .add(Math.max(0, ...tasks.map((task) => task.day)), 'day')
        .format('YYYY-MM-DD');

    return sequelize.transaction(async (transaction) => {
        const project = await Project.create(
            {
                uid: generateUid(),
                name,
                description,
                status: 'planned',
                user_id: user.id,
                start_date_at: startDateTimeToUTC(date, null, timezone).value,
                due_date_at: processDueDateForStorage(lastDay, timezone),
            },
            { transaction }
        );
        for (const task of tasks) {
            await Task.create(
                {
                    uid: generateUid(),
                    name: task.name,
                    note: task.note,
                    priority: null,
                    estimated_minutes: task.minutes,
                    ...datesFor(task, date, today, timezone),
                    status: Task.STATUS.NOT_STARTED,
                    project_id: project.id,
                    user_id: user.id,
                    recurrence_type: 'none',
                },
                { transaction }
            );
        }
        return { uid: project.uid, name: project.name };
    });
}

module.exports = { startProject };
