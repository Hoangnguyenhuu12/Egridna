import { Task } from '../entities/Task';
import names from '../../backend/modules/rewards/suggestionNames.json';
import { RewardIconKey } from './rewardIcons';

// Egridna: ready-made habits, tasks and rewards, offered on the Rewards page.
// Everything can be renamed, repriced or left out before and after adding it.
// Coins follow the 1 to 5 scale: 1 for brushing teeth, 2-3 for homework, 5 for
// a deadline or an exam. The names live in the backend file above, which renames
// added items when the language changes. Doing most of the habits earns roughly one movie a
// week.

export type SuggestionGroup =
    'care' | 'study' | 'training' | 'home' | 'tasks' | 'rewards';

export interface Suggestion {
    id: string;
    group: SuggestionGroup;
    name: { vi: string; en: string };
    // Earned by a habit or task, or the price of a reward.
    coins: number;
    // Ticked when the list opens.
    selected: boolean;
    icon?: RewardIconKey;
    habit?: Partial<Task>;
}

export const SUGGESTION_GROUPS: SuggestionGroup[] = [
    'care',
    'study',
    'training',
    'home',
    'tasks',
    'rewards',
];

const daily = (time?: 'morning' | 'afternoon' | 'evening'): Partial<Task> => ({
    habit_frequency_period: 'daily',
    habit_target_count: 1,
    habit_time_of_day: time ?? null,
});

// Days as in Date.getDay(): 0 is Sunday.
const onDays = (...days: number[]): Partial<Task> => ({
    ...daily(),
    habit_schedule_days: days,
});

const timesAWeek = (count: number): Partial<Task> => ({
    habit_frequency_period: 'weekly',
    habit_target_count: count,
});

const habit = (
    id: string,
    group: SuggestionGroup,
    coins: number,
    settings: Partial<Task>
): Suggestion => ({
    id,
    group,
    name: names[id as keyof typeof names],
    coins,
    selected: true,
    habit: settings,
});

const task = (id: string, coins: number): Suggestion => ({
    id,
    group: 'tasks',
    name: names[id as keyof typeof names],
    coins,
    // One-off: added when there is a real deadline to attach it to.
    selected: false,
});

const reward = (
    id: string,
    icon: RewardIconKey,
    coins: number
): Suggestion => ({
    id,
    group: 'rewards',
    icon,
    name: names[id as keyof typeof names],
    coins,
    selected: true,
});

const TUESDAY = 2;
const WEDNESDAY = 3;
const FRIDAY = 5;
const SATURDAY = 6;
const SUNDAY = 0;

export const SUGGESTIONS: Suggestion[] = [
    habit('teeth-morning', 'care', 1, daily('morning')),
    habit('bed', 'care', 1, daily('morning')),
    habit('teeth-evening', 'care', 1, daily('evening')),
    habit('sleep', 'care', 1, daily('evening')),
    habit('review', 'care', 1, {
        ...daily('evening'),
        habit_reminder_time: '21:00',
    }),
    habit('school', 'study', 2, onDays(WEDNESDAY, SATURDAY)),
    habit('prepare', 'study', 2, onDays(TUESDAY, FRIDAY)),
    habit('homework', 'study', 3, onDays(TUESDAY, FRIDAY)),
    habit('exercise', 'training', 2, daily()),
    habit('gym', 'training', 3, timesAWeek(3)),
    habit('piano', 'training', 2, timesAWeek(3)),
    habit('chess', 'training', 2, timesAWeek(2)),
    habit('dishes', 'home', 1, daily()),
    habit('room', 'home', 2, onDays(SUNDAY)),
    habit('laundry', 'home', 2, onDays(SUNDAY)),

    task('deadline', 5),
    task('exam', 5),
    task('slides', 3),

    reward('reels', 'phone', 3),
    reward('game-short', 'game', 3),
    reward('youtube', 'video', 5),
    reward('snack', 'snack', 10),
    reward('bubble-tea', 'drink', 20),
    reward('eat-out', 'food', 40),
    reward('game-long', 'arcade', 60),
    reward('movie', 'movie', 80),
    reward('friends', 'friends', 100),
    reward('shopping', 'shopping', 200),
    reward('big', 'bigGift', 500),
];

// How often a habit comes up in a week, for the weekly estimate.
export const timesPerWeek = (settings: Partial<Task>): number =>
    settings.habit_frequency_period === 'weekly'
        ? (settings.habit_target_count ?? 1)
        : (settings.habit_schedule_days?.length ?? 7);

// A name in the app language when it is a suggested one. Coin history keeps the
// name from when the coins moved, with "🔥7" added for a streak.
export const suggestedName = (
    label: string | null | undefined,
    language: string
): string => {
    if (!label) return '';
    const [name, streak] = label.split(' 🔥');
    const known = Object.values(names).find(
        (pair) => pair.vi === name || pair.en === name
    );
    const shown = known
        ? known[language?.startsWith('en') ? 'en' : 'vi']
        : name;
    return streak ? `${shown} · ${streak}` : shown;
};
