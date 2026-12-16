// Egridna: the scheduler used on serverless hosts.
const {
    cronMatches,
    firedBetween,
    isEnabled,
} = require('../../../../modules/tasks/catchUpScheduler');

const at = (iso) => new Date(iso);

describe('catch-up scheduler', () => {
    it('reads the cron expressions the task scheduler uses', () => {
        expect(cronMatches('0 7 * * *', at('2026-12-16T07:00:00Z'))).toBe(true);
        expect(cronMatches('0 7 * * *', at('2026-12-16T07:01:00Z'))).toBe(
            false
        );
        expect(cronMatches('0 7 * * 1-5', at('2026-12-19T07:00:00Z'))).toBe(
            false
        );
        expect(cronMatches('*/15 * * * *', at('2026-12-16T09:45:00Z'))).toBe(
            true
        );
        expect(cronMatches('0 */4 * * *', at('2026-12-16T09:00:00Z'))).toBe(
            false
        );
        expect(cronMatches('* * * * *', at('2026-12-16T09:13:00Z'))).toBe(true);
    });

    it('finds a run time that passed since the last run', () => {
        expect(
            firedBetween(
                '0 7 * * *',
                at('2026-12-16T06:30:00Z'),
                at('2026-12-16T09:00:00Z')
            )
        ).toBe(true);
        expect(
            firedBetween(
                '0 7 * * *',
                at('2026-12-16T07:00:00Z'),
                at('2026-12-16T09:00:00Z')
            )
        ).toBe(false);
    });

    it('stays off on a normal server', () => {
        expect(isEnabled()).toBe(false);
    });
});
