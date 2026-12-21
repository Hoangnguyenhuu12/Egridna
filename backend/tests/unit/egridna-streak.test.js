const { walkStreak } = require('../../modules/rewards/streak');

// "x" is a day with something finished, "." a missed one; the last is today.
const walk = (days, boughtOn = []) => {
    const date = (i) => `2026-12-${String(i + 1).padStart(2, '0')}`;
    return walkStreak({
        activeDays: [...days].flatMap((d, i) => (d === 'x' ? [date(i)] : [])),
        boughtDays: boughtOn.map(date),
        today: date(days.length - 1),
    });
};

describe('Egridna streak', () => {
    it.each([
        ['nothing yet', '.', [], 0, 0],
        ['today only', 'x', [], 1, 0],
        ['today not done yet keeps the streak', 'xx.', [], 2, 0],
        ['a missed day ends it', 'xx.x', [], 1, 0],
        ['7 days bring a shield', 'xxxxxxx', [], 7, 1],
        ['the shield covers one missed day', 'xxxxxxx.x', [], 8, 0],
        ['but not two', 'xxxxxxx..x', [], 1, 0],
        ['two shields cover two', 'xxxxxxx..x', [2], 8, 0],
        ['never more than 2 shields', 'xxxxxxx', [0, 1], 7, 2],
        ['14 days bring two', 'xxxxxxxxxxxxxx', [], 14, 2],
        ['a shield waits while there is no streak', 'x....x', [2], 1, 1],
        ['bought after the miss is too late', 'xx.x', [3], 1, 1],
    ])('%s', (_name, days, bought, streak, shields) => {
        expect(walk(days, bought)).toMatchObject({ days: streak, shields });
    });

    it('says when a shield was used yesterday, and only then', () => {
        expect(walk('xxxxxxx..').saved_yesterday).toBe(true);
        expect(walk('xxxxxxx.x').saved_yesterday).toBe(true);
        expect(walk('xxxxxxx.xx').saved_yesterday).toBe(false);
        expect(walk('x..').saved_yesterday).toBe(false);
    });

    it('ignores days after today and crosses months', () => {
        expect(
            walkStreak({
                activeDays: ['2026-02-28', '2026-03-01', '2026-03-05'],
                today: '2026-03-01',
            })
        ).toMatchObject({ days: 2, done_today: true });
    });
});
