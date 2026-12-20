import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import CalendarTimeGrid from '../Calendar/CalendarTimeGrid';
import { layoutDay, tasksToEvents } from '../Calendar/calendarEvents';
import { Task } from '../../entities/Task';

const task = (id: number, rest: Partial<Task>) =>
    ({ id, uid: `u${id}`, name: `Task ${id}`, status: 0, ...rest }) as Task;

const trip = [
    task(1, {
        due_date: '2026-12-30',
        due_time: '09:00',
        due_has_time: true,
        estimated_minutes: 90,
    }),
    task(2, { due_date: '2026-12-30', due_time: '23:59', due_has_time: false }),
];

const days = [new Date(2026, 11, 30), new Date(2026, 11, 31)];
// 48px an hour; the hours start at y = 100 and each day is 200px wide.
const at = (hour: number, day = 0) => ({
    clientX: day * 200 + 100,
    clientY: 100 + hour * 48,
});

const pointer = (type: string, target: EventTarget, where = {}) =>
    act(() => {
        target.dispatchEvent(
            new MouseEvent(type, { bubbles: true, button: 0, ...where })
        );
    });

describe('Calendar dragging', () => {
    const drop = jest.fn();
    const resize = jest.fn();
    const open = jest.fn();
    const slot = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(
            HTMLElement.prototype,
            'getBoundingClientRect'
        ).mockImplementation(function (this: HTMLElement) {
            const body = this.className.includes('relative grid');
            const height = body ? 1152 : 100;
            const top = body ? 100 : 0;
            return {
                left: 0,
                top,
                width: 400,
                height,
                bottom: top + height,
            } as DOMRect;
        });
        render(
            <CalendarTimeGrid
                days={days}
                events={tasksToEvents(trip)}
                onEventDrop={drop}
                onEventResize={resize}
                onEventClick={open}
                onSlotClick={slot}
            />
        );
    });
    afterEach(() => jest.restoreAllMocks());

    const timed = () => screen.getByTitle(/Task 1/);
    const wholeDay = () => screen.getByTitle(/Task 2/);

    it('puts a timed task at its time and a task without one above', () => {
        expect(timed().style.top).toBe(`${9 * 48}px`);
        expect(timed().style.height).toBe(`${1.5 * 48}px`);
        expect(
            screen.getByTestId('calendar-day-2026-12-30')
        ).not.toContainElement(wholeDay());
    });

    it('moves to another day and quarter of an hour', () => {
        // Taken half an hour below its top, so it lands half an hour higher.
        pointer('pointerdown', timed(), at(9.5));
        pointer('pointermove', window, at(14.77, 1));
        expect(screen.getByTestId('calendar-preview')).toHaveTextContent(
            '14:15 – 15:45'
        );
        pointer('pointerup', window, at(14.77, 1));

        expect(drop).toHaveBeenCalledTimes(1);
        const [event, start, allDay] = drop.mock.calls[0];
        expect(event.taskUid).toBe('u1');
        expect(start).toEqual(new Date(2026, 11, 31, 14, 15));
        expect(allDay).toBe(false);
        expect(screen.queryByTestId('calendar-preview')).toBeNull();
        // The click that ends a drag does not open the task.
        fireEvent.click(timed());
        expect(open).not.toHaveBeenCalled();
    });

    it('gives a whole-day task a time, and takes one away', () => {
        pointer('pointerdown', wholeDay(), { clientX: 50, clientY: 0 });
        pointer('pointermove', window, at(8));
        pointer('pointerup', window, at(8));
        expect(drop.mock.calls[0].slice(1)).toEqual([
            new Date(2026, 11, 30, 8),
            false,
        ]);

        pointer('pointerdown', timed(), at(9));
        pointer('pointermove', window, { clientX: 300, clientY: 80 });
        pointer('pointerup', window, { clientX: 300, clientY: 80 });
        expect(drop.mock.calls[1].slice(1)).toEqual([
            new Date(2026, 11, 31),
            true,
        ]);
    });

    it('changes how long a task takes by its bottom edge', () => {
        pointer('pointerdown', screen.getByTestId('calendar-resize'), at(10.5));
        pointer('pointermove', window, at(12));
        pointer('pointerup', window, at(12));
        expect(resize).toHaveBeenCalledWith(
            expect.objectContaining({ taskUid: 'u1' }),
            180
        );
        expect(drop).not.toHaveBeenCalled();
    });

    it('puts the task back on Escape', () => {
        pointer('pointerdown', timed(), at(9));
        pointer('pointermove', window, at(15));
        fireEvent.keyDown(window, { key: 'Escape' });
        pointer('pointerup', window, at(15));
        expect(drop).not.toHaveBeenCalled();
        expect(screen.queryByTestId('calendar-preview')).toBeNull();
    });

    it('opens a task on click and offers the half hour clicked', () => {
        fireEvent.click(timed());
        expect(open).toHaveBeenCalledTimes(1);

        fireEvent.click(
            screen.getByTestId('calendar-day-2026-12-31'),
            at(13.7, 1)
        );
        expect(slot).toHaveBeenCalledWith(
            new Date(2026, 11, 31, 13, 30),
            false
        );
    });
});

describe('layoutDay', () => {
    const box = (id: string, from: number, to: number) => ({
        id,
        title: id,
        type: 'task' as const,
        start: new Date(2026, 11, 30, from),
        end: new Date(2026, 11, 30, to),
    });

    it('puts overlapping boxes side by side and leaves the rest full width', () => {
        const laid = layoutDay(
            [
                box('a', 9, 12),
                box('b', 10, 11),
                box('c', 11, 12),
                box('d', 14, 15),
            ],
            days[0]
        );
        expect(laid.map((s) => [s.event.id, s.column, s.columns])).toEqual([
            ['a', 0, 2],
            ['b', 1, 2],
            ['c', 1, 2],
            ['d', 0, 1],
        ]);
    });

    it('carries a night flight over to the next morning', () => {
        const flight = {
            ...box('f', 23, 24),
            end: new Date(2026, 11, 31, 3),
        };
        expect(layoutDay([flight], days[0])[0]).toMatchObject({
            from: 1380,
            to: 1440,
            isLast: false,
        });
        expect(layoutDay([flight], days[1])[0]).toMatchObject({
            from: 0,
            to: 180,
            isLast: true,
        });
    });
});
