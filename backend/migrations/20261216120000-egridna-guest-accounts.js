'use strict';

// Egridna: temporary guest accounts for people who want to look inside
// before signing up. A guest is deleted after 24 hours without use.
module.exports = {
    async up(queryInterface, Sequelize) {
        const users = await queryInterface.describeTable('users');
        if (!users.is_guest) {
            await queryInterface.addColumn('users', 'is_guest', {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            });
        }
        if (!users.guest_last_active_at) {
            await queryInterface.addColumn('users', 'guest_last_active_at', {
                type: Sequelize.DATE,
                allowNull: true,
            });
        }
        await queryInterface.addIndex('users', ['is_guest'], {
            name: 'users_is_guest',
            where: { is_guest: true },
        });
    },

    async down(queryInterface) {
        await queryInterface.removeIndex('users', 'users_is_guest');
        await queryInterface.removeColumn('users', 'guest_last_active_at');
        await queryInterface.removeColumn('users', 'is_guest');
    },
};
