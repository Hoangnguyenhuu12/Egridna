import names from '../../backend/modules/rewards/suggestionNames.json';
import { RewardIconKey } from './rewardIcons';

// Egridna: the welcome page asks three quick questions and turns the answers
// into ready-picked habits, first tasks and rewards. Names live in the backend
// file above, so they follow the app language. Coins keep the 1 to 5 scale.

export type Interest =
    'study' | 'move' | 'home' | 'rest' | 'read' | 'music' | 'money' | 'people';
export type FreeTime = 'morning' | 'afternoon' | 'evening' | 'any';
export type Treat = 'games' | 'watch' | 'food' | 'shop' | 'friends' | 'scroll';

type NameId = keyof typeof names;

export interface SurveyHabit {
    id: NameId;
    coins: number;
    /** Tied to a part of the day, whenever the person is free. */
    time?: Exclude<FreeTime, 'any'>;
    /** Times a week; every day without it. */
    weekly?: number;
}

export interface SurveyReward {
    id: NameId;
    coins: number;
    icon: RewardIconKey;
}

// `icon` is a file in public/twemoji.
export const INTERESTS: { id: Interest; icon: string }[] = [
    { id: 'study', icon: '1f4da' },
    { id: 'move', icon: '1f3c3' },
    { id: 'home', icon: '1f3e0' },
    { id: 'rest', icon: '1f634' },
    { id: 'read', icon: '1f4d6' },
    { id: 'music', icon: '1f3b5' },
    { id: 'money', icon: '1f4b0' },
    { id: 'people', icon: '1f46a' },
];

export const FREE_TIMES: { id: FreeTime; icon: string }[] = [
    { id: 'morning', icon: '1f305' },
    { id: 'afternoon', icon: '2600' },
    { id: 'evening', icon: '1f319' },
    { id: 'any', icon: '1f3b2' },
];

export const TREATS: { id: Treat; icon: string }[] = [
    { id: 'games', icon: '1f3ae' },
    { id: 'watch', icon: '1f3ac' },
    { id: 'food', icon: '1f9cb' },
    { id: 'shop', icon: '1f6cd' },
    { id: 'friends', icon: '1f465' },
    { id: 'scroll', icon: '1f4f1' },
];

// The easiest one first: it is the one picked ahead of time.
const HABITS: Record<Interest, SurveyHabit[]> = {
    study: [
        { id: 'welcome-study', coins: 2 },
        { id: 'homework', coins: 3, weekly: 3 },
        { id: 'prepare', coins: 2, weekly: 3 },
    ],
    move: [
        { id: 'welcome-walk', coins: 1 },
        { id: 'exercise', coins: 2 },
        { id: 'gym', coins: 3, weekly: 3 },
    ],
    home: [
        { id: 'welcome-tidy', coins: 1 },
        { id: 'bed', coins: 1, time: 'morning' },
        { id: 'dishes', coins: 1 },
    ],
    rest: [
        { id: 'sleep', coins: 1, time: 'evening' },
        { id: 'welcome-water', coins: 1 },
        { id: 'survey-screen', coins: 1, time: 'evening' },
    ],
    read: [{ id: 'welcome-read', coins: 1 }],
    music: [{ id: 'survey-music', coins: 2 }],
    money: [{ id: 'survey-money', coins: 1, time: 'evening' }],
    people: [{ id: 'survey-message', coins: 1 }],
};

// Fill the list when few interests were picked.
const EASY_HABITS: SurveyHabit[] = [
    HABITS.rest[1],
    HABITS.move[0],
    HABITS.home[0],
    HABITS.rest[0],
    HABITS.read[0],
];

const TASKS: Record<Interest, NameId> = {
    study: 'survey-task-study',
    move: 'survey-task-move',
    home: 'survey-task-home',
    rest: 'survey-task-rest',
    read: 'survey-task-read',
    music: 'survey-task-music',
    money: 'survey-task-money',
    people: 'survey-task-people',
};

const REWARDS: Record<Treat, SurveyReward[]> = {
    games: [
        { id: 'game-short', coins: 3, icon: 'game' },
        { id: 'game-long', coins: 60, icon: 'arcade' },
    ],
    watch: [
        { id: 'youtube', coins: 5, icon: 'video' },
        { id: 'movie', coins: 80, icon: 'movie' },
    ],
    food: [
        { id: 'snack', coins: 10, icon: 'snack' },
        { id: 'bubble-tea', coins: 20, icon: 'drink' },
        { id: 'eat-out', coins: 40, icon: 'food' },
    ],
    shop: [
        { id: 'shopping', coins: 200, icon: 'shopping' },
        { id: 'big', coins: 500, icon: 'bigGift' },
    ],
    friends: [{ id: 'friends', coins: 100, icon: 'friends' }],
    scroll: [{ id: 'reels', coins: 3, icon: 'phone' }],
};

const QUICK_REWARD: SurveyReward = {
    id: 'survey-nap',
    coins: 5,
    icon: 'sleep',
};

export const MIN_HABITS = 3;
const LEAST_HABITS = 5;
const MOST_HABITS = 8;
const MOST_TASKS = 2;

export interface SurveyAnswers {
    interests: Interest[];
    time: FreeTime;
    treats: Treat[];
}

export interface SurveyPlan {
    /** The first MIN_HABITS are the ones to pick ahead of time. */
    habits: SurveyHabit[];
    tasks: NameId[];
    rewards: SurveyReward[];
}

/** What to offer for these answers. Interests take turns, so each one picked
 * gets a habit before any gets a second. */
export const planFromSurvey = ({
    interests,
    treats,
}: SurveyAnswers): SurveyPlan => {
    const habits: SurveyHabit[] = [];
    const add = (habit: SurveyHabit | undefined, most: number) => {
        if (!habit || habits.length >= most) return;
        if (!habits.some(({ id }) => id === habit.id)) habits.push(habit);
    };
    for (let turn = 0; turn < 3; turn++) {
        interests.forEach((interest) =>
            add(HABITS[interest][turn], MOST_HABITS)
        );
    }
    EASY_HABITS.forEach((habit) => add(habit, LEAST_HABITS));

    const rewards = treats.flatMap((treat) => REWARDS[treat]);
    // Something has to be within reach on the first day.
    if (!rewards.some(({ coins }) => coins <= QUICK_REWARD.coins)) {
        rewards.push(QUICK_REWARD);
    }
    return {
        habits,
        tasks: interests.slice(0, MOST_TASKS).map((id) => TASKS[id]),
        rewards: rewards.sort((a, b) => a.coins - b.coins),
    };
};

export const surveyName = (id: string, language: string): string =>
    names[id as NameId][language?.startsWith('en') ? 'en' : 'vi'];

export const partOfDay = (habit: SurveyHabit, time: FreeTime) =>
    habit.time ?? (time === 'any' ? null : time);
