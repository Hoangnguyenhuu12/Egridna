const { DataTypes } = require('sequelize');
const { uid } = require('../utils/uid');

// Egridna: one row per change to a user's coin balance. The balance is the sum
// of `amount` over a user's rows, so nothing is ever edited in place: undoing
// a completion adds a negative row instead of deleting the positive one.
module.exports = (sequelize) => {
    const CoinTransaction = sequelize.define(
        'CoinTransaction',
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            uid: {
                type: DataTypes.STRING,
                allowNull: false,
                unique: true,
                defaultValue: uid,
            },
            user_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
                references: { model: 'users', key: 'id' },
            },
            amount: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            // task_done | task_undone | checkin | checkin_undone |
            // streak_bonus | project_done | project_undone | goal_achieved |
            // goal_reopened | reward_redeemed | reward_refunded | daily_gift |
            // shield_bought | login_day | login_streak | adjustment
            kind: {
                type: DataTypes.STRING(32),
                allowNull: false,
            },
            task_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: { model: 'tasks', key: 'id' },
            },
            // A recurring or habit check-in (recurring_completions.id). Not a
            // foreign key: the ledger keeps the row after a check-in is deleted.
            completion_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            reward_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: { model: 'rewards', key: 'id' },
            },
            // On a refund: the purchase it gives back.
            refund_of_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            project_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: { model: 'projects', key: 'id' },
                onDelete: 'SET NULL',
            },
            goal_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: { model: 'goals', key: 'id' },
                onDelete: 'SET NULL',
            },
            // Task or reward name at the time, so history reads well after
            // the task is renamed or deleted.
            label: {
                type: DataTypes.STRING,
                allowNull: true,
            },
        },
        {
            tableName: 'coin_transactions',
            underscored: true,
            updatedAt: false,
            indexes: [
                { fields: ['user_id', 'created_at'] },
                { fields: ['task_id'] },
                { fields: ['completion_id'] },
                { fields: ['project_id'] },
                { fields: ['goal_id'] },
                { fields: ['refund_of_id'], unique: true },
            ],
        }
    );

    return CoinTransaction;
};
