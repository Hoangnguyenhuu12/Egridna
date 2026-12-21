'use strict';

// Egridna: the Twemoji picture picked for a project. Empty means the app
// suggests one from the project's name.
module.exports = {
    async up(queryInterface, Sequelize) {
        const projects = await queryInterface.describeTable('projects');
        if (!projects.icon) {
            await queryInterface.addColumn('projects', 'icon', {
                type: Sequelize.STRING(32),
                allowNull: true,
            });
        }
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('projects', 'icon');
    },
};
