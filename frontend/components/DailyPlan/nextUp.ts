import { Task } from '../../entities/Task';
import { CoinWallet } from '../../utils/rewardsService';

// Egridna: what the "Next up" card on Today shows.

const partOfDay = (hour: number) =>
    hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';

// Habits meant for this part of the day, then tasks, then habits for any time,
// then habits meant for another part of the day. Anything put off goes last.
export function pickNext(
    habits: Task[],
    tasks: Task[],
    later: string[],
    now = new Date()
): Task | null {
    const part = partOfDay(now.getHours());
    const queue = [
        ...habits.filter((habit) => habit.habit_time_of_day === part),
        ...tasks,
        ...habits.filter((habit) => !habit.habit_time_of_day),
        ...habits.filter(
            (habit) =>
                habit.habit_time_of_day && habit.habit_time_of_day !== part
        ),
    ];
    const fresh = queue.find((task) => !later.includes(task.uid ?? ''));
    if (fresh) return fresh;
    for (const uid of later) {
        const task = queue.find((item) => item.uid === uid);
        if (task) return task;
    }
    return null;
}

// Mirrors coinsForTask on the server.
export function coinsFor(
    task: Task,
    defaults?: CoinWallet['defaults']
): number | null {
    if (task.reward_coins !== null && task.reward_coins !== undefined)
        return Math.min(5, Math.max(0, task.reward_coins));
    if (!defaults) return null;
    const { priority } = task;
    if (priority === 'high' || priority === 2) return defaults.high;
    if (priority === 'medium' || priority === 1) return defaults.medium;
    return defaults.low;
}
