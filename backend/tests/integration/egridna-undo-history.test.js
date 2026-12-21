const request = require('supertest');
const app = require('../../app');
const { CoinTransaction, RecurringCompletion, Task } = require('../../models');
const { createTestUser } = require('../helpers/testUtils');

// Hooks credit coins after the transaction commits, so give them a tick.
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('Egridna: undo a mistake from the coin history', () => {
    let user, agent;

    beforeEach(async () => {
        user = await createTestUser({
            email: `undo-${Date.now()}@example.com`,
        });
        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
    });

    const history = async () => {
        await settle();
        const res = await agent.get('/api/coins/history');
        expect(res.status).toBe(200);
        return res.body.transactions;
    };
    const balance = async () => {
        await settle();
        return (await agent.get('/api/coins')).body.balance;
    };

    it('reopens a task finished by mistake and removes it from the history', async () => {
        const created = await agent
            .post('/api/task')
            .send({ name: 'Wipe the desk', priority: 1 });
        await agent
            .patch(`/api/task/${created.body.uid}`)
            .send({ status: 'done' });
        expect(await balance()).toBe(3);

        const [row] = await history();
        expect(row).toMatchObject({ kind: 'task_done', undoable: true });

        const res = await agent.post(`/api/coins/${row.uid}/undo`);
        expect(res.status).toBe(200);
        expect(res.body.balance).toBe(0);

        const task = await Task.findOne({ where: { uid: created.body.uid } });
        expect(task.status).toBe(Task.STATUS.NOT_STARTED);
        expect(task.completed_at).toBeNull();
        expect(await history()).toEqual([]);
        expect(await balance()).toBe(0);

        // Finishing it for real later earns the coins again.
        await agent
            .patch(`/api/task/${created.body.uid}`)
            .send({ status: 'done' });
        expect(await balance()).toBe(3);
    });

    it('removes a habit check-in made by mistake', async () => {
        const res = await agent.post('/api/habits').send({ name: 'Piano' });
        const habit = res.body.habit;
        await agent.post(`/api/habits/${habit.uid}/complete`).send({});
        expect(await balance()).toBe(1);

        const [row] = await history();
        expect(row).toMatchObject({ kind: 'checkin', undoable: true });

        const undo = await agent.post(`/api/coins/${row.uid}/undo`);
        expect(undo.status).toBe(200);
        expect(
            await RecurringCompletion.count({ where: { task_id: habit.id } })
        ).toBe(0);
        expect(await history()).toEqual([]);
        expect(await balance()).toBe(0);
    });

    it('does not undo entries that are not a finished task or check-in', async () => {
        const created = await agent
            .post('/api/task')
            .send({ name: 'Read', priority: 0 });
        await agent
            .patch(`/api/task/${created.body.uid}`)
            .send({ status: 'done' });
        await agent
            .patch(`/api/task/${created.body.uid}`)
            .send({ status: 'not_started' });
        const rows = await history();
        // Reopened by hand: nothing left to undo.
        expect(rows.every((r) => r.undoable === false)).toBe(true);
        const res = await agent.post(`/api/coins/${rows[0].uid}/undo`);
        expect(res.status).toBe(400);
    });

    it('only touches the signed-in user’s own history', async () => {
        const created = await agent.post('/api/task').send({ name: 'Mine' });
        await agent
            .patch(`/api/task/${created.body.uid}`)
            .send({ status: 'done' });
        const [row] = await history();

        const other = await createTestUser({
            email: `undo-other-${Date.now()}@example.com`,
        });
        const otherAgent = request.agent(app);
        await otherAgent
            .post('/api/login')
            .send({ email: other.email, password: 'password123' });
        const res = await otherAgent.post(`/api/coins/${row.uid}/undo`);
        expect(res.status).toBe(404);
        expect(await CoinTransaction.count({ where: { uid: row.uid } })).toBe(
            1
        );
    });
});
