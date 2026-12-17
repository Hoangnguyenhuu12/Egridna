'use strict';

// Egridna: notifications about other people (sharing, assigning, comments,
// mentions) never matter on a one-person instance. The rows are still
// written, so the sharing and assignment code keeps working as before, but
// they stay out of the bell and are not sent to email, Telegram, push,
// Apprise or webhooks. To bring one back, take it off these lists.
// The webhook event names are in frontend/components/Profile/tabs/WebhooksCard.tsx.

const { Op } = require('sequelize');

const HIDDEN_NOTIFICATION_TYPES = [
    'task_assigned',
    'comment_added',
    'mention',
    'share_invitation',
];

// "system" notifications that are about other people, by data.reason
const HIDDEN_SYSTEM_REASONS = ['share_left', 'assignee_lost_access'];

const isHiddenNotification = ({ type, data } = {}) =>
    HIDDEN_NOTIFICATION_TYPES.includes(type) ||
    (type === 'system' && HIDDEN_SYSTEM_REASONS.includes(data?.reason));

// Merged into a Notification where clause to leave hidden ones out.
const visibleNotificationsWhere = () => ({
    type: { [Op.notIn]: HIDDEN_NOTIFICATION_TYPES },
    [Op.or]: [
        { type: { [Op.ne]: 'system' } },
        { data: null },
        { data: { reason: null } },
        { data: { reason: { [Op.notIn]: HIDDEN_SYSTEM_REASONS } } },
    ],
});

module.exports = {
    HIDDEN_NOTIFICATION_TYPES,
    HIDDEN_SYSTEM_REASONS,
    isHiddenNotification,
    visibleNotificationsWhere,
};
