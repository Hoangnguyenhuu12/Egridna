'use strict';

// Egridna: uploaded files kept in the database for serverless hosts.
module.exports = {
    async up(queryInterface, Sequelize) {
        const tables = await queryInterface.showAllTables();
        if (tables.includes('stored_files')) return;
        await queryInterface.createTable('stored_files', {
            path: {
                type: Sequelize.STRING(512),
                primaryKey: true,
            },
            data: {
                type: Sequelize.BLOB,
                allowNull: false,
            },
            size: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
            },
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('stored_files');
    },
};
