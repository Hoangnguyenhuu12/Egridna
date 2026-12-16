'use strict';

// Egridna: coins earned on task completion and rewards bought with them.
module.exports = {
    async up(queryInterface, Sequelize) {
        const tasks = await queryInterface.describeTable('tasks');
        if (!tasks.reward_coins) {
            await queryInterface.addColumn('tasks', 'reward_coins', {
                type: Sequelize.INTEGER,
                allowNull: true,
                defaultValue: null,
            });
        }

        const tables = (await queryInterface.showAllTables()).map((t) =>
            typeof t === 'string' ? t : t.tableName
        );

        if (!tables.includes('rewards')) {
            await queryInterface.createTable('rewards', {
                id: {
                    type: Sequelize.INTEGER,
                    primaryKey: true,
                    autoIncrement: true,
                    allowNull: false,
                },
                uid: { type: Sequelize.STRING, allowNull: false, unique: true },
                user_id: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    references: { model: 'users', key: 'id' },
                    onDelete: 'CASCADE',
                    onUpdate: 'CASCADE',
                },
                name: { type: Sequelize.STRING, allowNull: false },
                description: { type: Sequelize.TEXT, allowNull: true },
                cost: { type: Sequelize.INTEGER, allowNull: false },
                icon: { type: Sequelize.STRING(16), allowNull: true },
                archived_at: { type: Sequelize.DATE, allowNull: true },
                created_at: { type: Sequelize.DATE, allowNull: false },
                updated_at: { type: Sequelize.DATE, allowNull: false },
            });
            await queryInterface.addIndex('rewards', ['user_id']);
        }

        if (!tables.includes('coin_transactions')) {
            await queryInterface.createTable('coin_transactions', {
                id: {
                    type: Sequelize.INTEGER,
                    primaryKey: true,
                    autoIncrement: true,
                    allowNull: false,
                },
                uid: { type: Sequelize.STRING, allowNull: false, unique: true },
                user_id: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    references: { model: 'users', key: 'id' },
                    onDelete: 'CASCADE',
                    onUpdate: 'CASCADE',
                },
                amount: { type: Sequelize.INTEGER, allowNull: false },
                kind: { type: Sequelize.STRING(32), allowNull: false },
                task_id: {
                    type: Sequelize.INTEGER,
                    allowNull: true,
                    references: { model: 'tasks', key: 'id' },
                    onDelete: 'SET NULL',
                    onUpdate: 'CASCADE',
                },
                completion_id: { type: Sequelize.INTEGER, allowNull: true },
                reward_id: {
                    type: Sequelize.INTEGER,
                    allowNull: true,
                    references: { model: 'rewards', key: 'id' },
                    onDelete: 'SET NULL',
                    onUpdate: 'CASCADE',
                },
                label: { type: Sequelize.STRING, allowNull: true },
                created_at: { type: Sequelize.DATE, allowNull: false },
            });
            await queryInterface.addIndex('coin_transactions', [
                'user_id',
                'created_at',
            ]);
            await queryInterface.addIndex('coin_transactions', ['task_id']);
            await queryInterface.addIndex('coin_transactions', [
                'completion_id',
            ]);
        }
    },

    async down(queryInterface) {
        await queryInterface.dropTable('coin_transactions');
        await queryInterface.dropTable('rewards');
        await queryInterface.removeColumn('tasks', 'reward_coins');
    },
};
