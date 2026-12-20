import React from 'react';
import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import CalendarMonthView from '../Calendar/CalendarMonthView';

jest.mock('../../utils/profileService', () => ({
    getFirstDayOfWeek: jest.fn().mockResolvedValue(1),
    getLocaleFirstDayOfWeek: jest.fn().mockReturnValue(1),
}));

const pointer = (type: string, target: EventTarget, x: number, y: number) =>
    act(() => {
        target.dispatchEvent(
            new MouseEvent(type, {
                bubbles: true,
                button: 0,
                clientX: x,
                clientY: y,
            })
        );
    });

it('holds the box where it was taken and keeps the time on the new day', async () => {
    const drop = jest.fn();
    const event = {
        id: 'task-1',
        taskUid: 'u1',
        title: 'Flight',
        type: 'task' as const,
        start: new Date(2026, 11, 29, 21, 45),
        end: new Date(2026, 11, 30, 2, 45),
    };
    const { container } = render(
        <CalendarMonthView
            currentDate={new Date(2026, 11, 1)}
            events={[event]}
            onEventDrop={drop}
        />
    );
    const box = await screen.findByTitle('Flight');
    box.getBoundingClientRect = () =>
        ({ left: 100, top: 200, width: 120 }) as DOMRect;
    document.elementsFromPoint = () => [
        container.querySelector('[data-calendar-day="2026-12-24"]')!,
    ];

    pointer('pointerdown', box, 170, 208);
    pointer('pointermove', window, 400, 100);
    const held = container.querySelector<HTMLElement>('.fixed')!;
    expect(held.style).toMatchObject({
        left: '330px',
        top: '92px',
        width: '120px',
    });
    expect(held).toHaveTextContent('21:45Flight');

    pointer('pointerup', window, 400, 100);
    expect(drop).toHaveBeenCalledWith(
        event,
        new Date(2026, 11, 24, 21, 45),
        false
    );
});
