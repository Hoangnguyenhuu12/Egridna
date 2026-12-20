const request = require('supertest');
const app = require('../../app');
const { Project, Task, Notification } = require('../../models');
const { checkDueTasks } = require('../../modules/tasks/dueTaskService');
const { createTestUser } = require('../helpers/testUtils');

describe('Egridna saved templates stay out of real work', () => {
    let user, agent, template;

    beforeEach(async () => {
        user = await createTestUser({
            email: `leak_${Date.now()}@example.com`,
        });
        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });

        const project = await Project.create({
            name: 'Real project',
            user_id: user.id,
        });
        template = await Project.create({
            name: 'Saved template',
            user_id: user.id,
            is_template: true,
        });
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const task = (name, project_id) =>
            Task.create({
                name,
                user_id: user.id,
                project_id,
                due_date: yesterday,
                status: 0,
            });
        await task('Real task', project.id);
        await task('Loose task', null);
        await task('Template task', template.id);
    });

    const names = (rows) => rows.map((row) => row.name).sort();

    it('lists only real projects', async () => {
        const res = await agent.get('/api/projects');
        expect(names(res.body.projects)).toEqual(['Real project']);
    });

    it('lists only real tasks, with or without a project', async () => {
        const all = await agent.get('/api/tasks');
        expect(names(all.body.tasks)).toEqual(['Loose task', 'Real task']);

        const today = await agent.get(
            '/api/tasks?type=today&include_lists=true'
        );
        expect(today.status).toBe(200);
        expect(JSON.stringify(today.body)).toContain('Real task');
        expect(JSON.stringify(today.body)).not.toContain('Template task');
    });

    it('sends no reminder for a task in a template', async () => {
        await checkDueTasks();
        const sent = JSON.stringify(
            await Notification.findAll({ where: { user_id: user.id } })
        );
        expect(sent).toContain('Real task');
        expect(sent).not.toContain('Template task');
    });

    it('still shows the template on the Templates page', async () => {
        const list = await agent.get('/api/templates');
        expect(names(list.body.templates)).toEqual(['Saved template']);

        const one = await agent.get(`/api/template/${template.uid}`);
        expect(names(one.body.Tasks)).toEqual(['Template task']);
    });
});
