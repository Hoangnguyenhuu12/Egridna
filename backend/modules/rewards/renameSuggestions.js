'use strict';

const { Op } = require('sequelize');
const { Task, Reward, Project } = require('../../models');
const names = require('./suggestionNames.json');

// Egridna: the ready-made habits, tasks and rewards, and the tasks and
// projects of the trial content, follow the app language.
// Only an exact suggested name is changed; names the user wrote stay as they
// are.
const LANGUAGES = ['vi', 'en'];

function renamesTo(language) {
    const from = LANGUAGES.find((other) => other !== language);
    return Object.values(names)
        .filter((name) => name[from] !== name[language])
        .map((name) => [name[from], name[language]]);
}

/**
 * Returns how many items were renamed.
 */
async function renameSuggestions(userId, language) {
    if (!LANGUAGES.includes(language)) return 0;
    const renames = new Map(renamesTo(language));
    let count = 0;
    for (const Model of [Task, Reward, Project]) {
        const rows = await Model.findAll({
            where: {
                user_id: userId,
                name: { [Op.in]: [...renames.keys()] },
            },
            attributes: ['name'],
            group: ['name'],
            raw: true,
        });
        for (const { name } of rows) {
            // Not an edit by the user: no task history, no new updated_at.
            const [changed] = await Model.update(
                { name: renames.get(name) },
                { where: { user_id: userId, name }, silent: true, hooks: false }
            );
            count += changed;
        }
    }
    return count;
}

module.exports = { renameSuggestions };
