'use strict';

// Egridna: coins for completing a project or achieving a goal. Like task_id,
// the link is cleared when the project or goal is deleted; the coins stay.
const COLUMNS = { project_id: 'projects', goal_id: 'goals' };

module.exports = {
    async up(queryInterface, Sequelize) {
        const existing =
            await queryInterface.describeTable('coin_transactions');
        for (const [column, table] of Object.entries(COLUMNS)) {
            if (existing[column]) continue;
            await queryInterface.addColumn('coin_transactions', column, {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: { model: table, key: 'id' },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE',
            });
            await queryInterface.addIndex('coin_transactions', [column]);
        }
    },

    async down(queryInterface) {
        for (const column of Object.keys(COLUMNS)) {
            await queryInterface.removeColumn('coin_transactions', column);
        }
    },
};
