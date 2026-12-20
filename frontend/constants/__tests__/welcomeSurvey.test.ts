import {
    INTERESTS,
    Interest,
    MIN_HABITS,
    TREATS,
    planFromSurvey,
    surveyName,
} from '../welcomeSurvey';

const plan = (interests: Interest[], treats = [TREATS[0].id]) =>
    planFromSurvey({ interests, treats, time: 'any' });
const ids = (items: { id: string }[]) => items.map(({ id }) => id);

describe('planFromSurvey', () => {
    it('gives every interest a habit before any gets a second', () => {
        expect(
            ids(plan(['study', 'music', 'home']).habits).slice(0, 4)
        ).toEqual([
            'welcome-study',
            'survey-music',
            'welcome-tidy',
            'homework',
        ]);
    });

    it('offers enough habits for a single interest, none twice', () => {
        INTERESTS.forEach(({ id }) => {
            const habits = ids(plan([id]).habits);
            expect(habits.length).toBeGreaterThanOrEqual(MIN_HABITS);
            expect(new Set(habits).size).toBe(habits.length);
        });
    });

    it('keeps the list short when everything is picked', () => {
        const all = plan(
            INTERESTS.map(({ id }) => id),
            TREATS.map(({ id }) => id)
        );
        expect(all.habits).toHaveLength(8);
        expect(all.tasks).toHaveLength(2);
        // The server takes at most 12.
        expect(all.rewards.length).toBeLessThanOrEqual(12);
    });

    it('always has a reward within reach on the first day', () => {
        TREATS.forEach(({ id }) =>
            expect(plan(['read'], [id]).rewards[0].coins).toBeLessThanOrEqual(5)
        );
    });

    it('names everything in both languages', () => {
        INTERESTS.forEach(({ id }) => {
            const { habits, tasks, rewards } = plan([id]);
            [...ids(habits), ...tasks, ...ids(rewards)].forEach((item) => {
                expect(surveyName(item, 'vi')).toBeTruthy();
                expect(surveyName(item, 'en-GB')).toBeTruthy();
            });
        });
    });
});
