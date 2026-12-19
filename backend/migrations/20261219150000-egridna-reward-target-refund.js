'use strict';

// Egridna: one reward to save up for (is_target), and a link from a refund to
// the purchase it gives back, unique so a purchase is refunded once at most.
module.exports = {
    async up(queryInterface, Sequelize) {
        const rewards = await queryInterface.describeTable('rewards');
        if (!rewards.is_target) {
            await queryInterface.addColumn('rewards', 'is_target', {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            });
        }
        const ledger = await queryInterface.describeTable('coin_transactions');
        if (!ledger.refund_of_id) {
            await queryInterface.addColumn(
                'coin_transactions',
                'refund_of_id',
                { type: Sequelize.INTEGER, allowNull: true }
            );
            await queryInterface.addIndex(
                'coin_transactions',
                ['refund_of_id'],
                { unique: true }
            );
        }
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('coin_transactions', 'refund_of_id');
        await queryInterface.removeColumn('rewards', 'is_target');
    },
};
