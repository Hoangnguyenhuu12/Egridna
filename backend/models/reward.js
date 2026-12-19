const { DataTypes } = require('sequelize');
const { uid } = require('../utils/uid');

// Egridna: a reward the user sets for themselves and buys with coins.
module.exports = (sequelize) => {
    const Reward = sequelize.define(
        'Reward',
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
            name: {
                type: DataTypes.STRING,
                allowNull: false,
                validate: { notEmpty: true, len: [1, 120] },
            },
            description: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            cost: {
                type: DataTypes.INTEGER,
                allowNull: false,
                validate: { min: 1, max: 100000 },
            },
            // A single emoji or short text shown on the reward card.
            icon: {
                type: DataTypes.STRING(16),
                allowNull: true,
            },
            // The one reward being saved up for, shown on Today.
            is_target: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            archived_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },
        },
        {
            tableName: 'rewards',
            underscored: true,
            indexes: [{ fields: ['user_id'] }],
        }
    );

    return Reward;
};
