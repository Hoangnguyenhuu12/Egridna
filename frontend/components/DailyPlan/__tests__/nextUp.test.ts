import { Task } from '../../../entities/Task';
import { coinsFor, pickNext } from '../nextUp';

const item = (uid: string, part?: string) =>
    ({ uid, name: uid, habit_time_of_day: part }) as Task;
const at = (hour: number) => new Date(2026, 11, 19, hour);

describe('pickNext', () => {
    const habits = [item('any'), item('am', 'morning'), item('pm', 'evening')];
    const tasks = [item('task')];

    it('takes habits for this part of the day first, then tasks', () => {
        expect(pickNext(habits, tasks, [], at(8))?.uid).toBe('am');
        expect(pickNext(habits, tasks, [], at(21))?.uid).toBe('pm');
        expect(pickNext(habits, tasks, [], at(14))?.uid).toBe('task');
        expect(pickNext([], [], [], at(14))).toBeNull();
    });

    it('comes back to things put off in the order they were put off', () => {
        expect(pickNext(habits, tasks, ['am', 'task'], at(8))?.uid).toBe('any');
        expect(
            pickNext(habits, tasks, ['task', 'am', 'any', 'pm'], at(8))?.uid
        ).toBe('task');
    });
});

it('shows the coins the server will give', () => {
    const defaults = { low: 1, medium: 3, high: 5 } as any;
    expect(coinsFor({ name: 'a', priority: 'high' } as Task, defaults)).toBe(5);
    expect(coinsFor({ name: 'a', priority: 1 } as any, defaults)).toBe(3);
    expect(coinsFor({ name: 'a' } as Task, defaults)).toBe(1);
    expect(coinsFor({ name: 'a', reward_coins: 35 } as Task)).toBe(5);
    expect(coinsFor({ name: 'a' } as Task)).toBeNull();
});
