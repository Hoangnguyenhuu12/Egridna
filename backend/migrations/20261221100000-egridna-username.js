'use strict';

// Egridna: a username to sign in with instead of the email. Stored
// lowercased; any number of accounts can have none.
module.exports = {
    async up(queryInterface, Sequelize) {
        const users = await queryInterface.describeTable('users');
        if (!users.username) {
            await queryInterface.addColumn('users', 'username', {
                type: Sequelize.STRING(20),
                allowNull: true,
            });
            await queryInterface.addIndex('users', ['username'], {
                unique: true,
                name: 'users_username_unique',
            });
        }
    },

    async down(queryInterface) {
        await queryInterface.removeIndex('users', 'users_username_unique');
        await queryInterface.removeColumn('users', 'username');
    },
};
