import { isDueSoon } from '../EisenhowerMatrix';
import { Task } from '../../../entities/Task';

jest.mock('../../Task/TaskItem', () => () => null);

const due = (due_date?: string) => isDueSoon({ due_date } as Task);

describe('isDueSoon', () => {
    beforeEach(() => {
        jest.useFakeTimers().setSystemTime(new Date(2026, 11, 31, 22, 0));
    });
    afterEach(() => jest.useRealTimers());

    it('counts overdue, today and tomorrow, across the new year', () => {
        expect(due('2026-12-20')).toBe(true);
        expect(due('2026-12-31')).toBe(true);
        expect(due('2027-01-01')).toBe(true);
        expect(due('2027-01-01T00:00:00.000Z')).toBe(true);
    });

    it('ignores later dates and tasks without one', () => {
        expect(due('2027-01-02')).toBe(false);
        expect(due(undefined)).toBe(false);
    });
});
