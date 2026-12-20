const request = require('supertest');
const moment = require('moment-timezone');
const app = require('../../app');
const { Project, Task } = require('../../models');
const { createTestUser } = require('../helpers/testUtils');

const ZONE = 'Asia/Ho_Chi_Minh';

describe('Egridna ready-made templates', () => {
    let user, agent;
    const date = moment.tz(ZONE).add(10, 'day').format('YYYY-MM-DD');
    const start = (body) =>
        agent
            .post('/api/template/start')
            .send({ name: 'Trip', date, tasks: [], ...body });
    const local = (value) => moment.tz(value, ZONE).format('YYYY-MM-DD HH:mm');

    beforeEach(async () => {
        user = await createTestUser({
            email: `template_${Date.now()}@example.com`,
            timezone: ZONE,
        });
        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
    });

    it('makes a project with every task on its day', async () => {
        const res = await start({
            description: 'Off we go',
            tasks: [
                { name: 'Pack', day: -1 },
                {
                    name: 'Fly',
                    day: 0,
                    time: '21:45',
                    minutes: 240,
                    note: 'A1',
                },
                { name: 'Unpack', day: 2 },
            ],
        });
        expect(res.status).toBe(201);

        const project = await Project.findOne({ where: { uid: res.body.uid } });
        expect(project.user_id).toBe(user.id);
        expect(project.is_template).toBe(false);
        expect(local(project.start_date_at)).toBe(`${date} 00:00`);

        const tasks = await Task.findAll({
            where: { project_id: project.id },
            order: [['id', 'ASC']],
        });
        const day = (n) => moment(date).add(n, 'day').format('YYYY-MM-DD');
        expect(local(tasks[0].due_date)).toBe(`${day(-1)} 23:59`);
        expect(tasks[0].due_has_time).toBe(false);
        expect(local(tasks[1].due_date)).toBe(`${date} 21:45`);
        expect(tasks[1].due_has_time).toBe(true);
        expect(tasks[1].priority).toBeNull();
        expect(tasks[1].estimated_minutes).toBe(240);
        expect(tasks[1].note).toBe('A1');
        expect(local(tasks[2].due_date)).toBe(`${day(2)} 23:59`);
    });

    it('moves a day that has gone by to today', async () => {
        const res = await start({ tasks: [{ name: 'Book', day: -30 }] });
        const project = await Project.findOne({ where: { uid: res.body.uid } });
        const task = await Task.findOne({ where: { project_id: project.id } });
        expect(local(task.due_date)).toBe(
            moment.tz(ZONE).format('YYYY-MM-DD') + ' 23:59'
        );
    });

    it('turns down what it cannot read, and makes nothing', async () => {
        const task = { name: 'Pack', day: 0 };
        for (const body of [
            { tasks: [] },
            { tasks: [task], date: 'soon' },
            { tasks: [task], name: ' ' },
            { tasks: [task, { name: '', day: 0 }] },
            { tasks: [{ ...task, day: 999 }] },
            { tasks: [{ ...task, time: '25:00' }] },
            { tasks: [{ ...task, minutes: 1 }] },
            { tasks: Array(61).fill(task) },
        ]) {
            expect((await start(body)).status).toBe(400);
        }
        expect(await Project.count({ where: { user_id: user.id } })).toBe(0);
    });

    it('needs a signed-in person', async () => {
        const res = await request(app).post('/api/template/start').send({});
        expect([401, 403]).toContain(res.status);
    });
});
