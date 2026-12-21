import React, { useState } from 'react';
import {
    addDays,
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isSameDay,
    isSameMonth,
    isToday,
    set,
    startOfMonth,
    startOfWeek,
} from 'date-fns';
import { useTranslation } from 'react-i18next';
import { DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import { CalendarEvent, isAllDay } from './calendarEvents';
import { CalendarGridProps } from './CalendarTimeGrid';
import { useFirstDayOfWeek } from './useFirstDayOfWeek';

const SHOWN = 3;

interface Held {
    event: CalendarEvent;
    // Where on the box it was taken, so it stays under the pointer there.
    grab: DragPoint;
    width: number;
}

const EVENT_CLASS =
    'select-none truncate rounded px-1.5 py-0.5 text-xs font-bold text-white [-webkit-touch-callout:none]';

const EventText: React.FC<{ event: CalendarEvent }> = ({ event }) => (
    <>
        {!isAllDay(event) && (
            <span className="mr-1 font-normal max-sm:hidden">
                {format(event.start, 'HH:mm')}
            </span>
        )}
        {event.title}
    </>
);

const dayUnder = ({ x, y }: DragPoint): string | null =>
    document
        .elementsFromPoint(x, y)
        .map((element) => element.getAttribute('data-calendar-day'))
        .find(Boolean) ?? null;

const CalendarMonthView: React.FC<
    CalendarGridProps & { currentDate: Date }
> = ({
    currentDate,
    events,
    locale,
    onEventClick,
    onEventDrop,
    onDayClick,
}) => {
    const { t } = useTranslation();
    const weekStartsOn = useFirstDayOfWeek();
    const [dragged, setDragged] = useState<
        (Held & { point: DragPoint; day: string | null }) | null
    >(null);

    const first = startOfWeek(startOfMonth(currentDate), { weekStartsOn });
    const days = eachDayOfInterval({
        start: first,
        end: endOfWeek(endOfMonth(currentDate), { weekStartsOn }),
    });
    const sorted = [...events].sort(
        (a, b) =>
            Number(isAllDay(b)) - Number(isAllDay(a)) ||
            a.start.getTime() - b.start.getTime()
    );

    const drag = usePointerDrag<Held>({
        onMove: (held, point) =>
            setDragged({ ...held, point, day: dayUnder(point) }),
        onEnd: ({ event }, point) => {
            setDragged(null);
            const key = dayUnder(point);
            if (!key || key === format(event.start, 'yyyy-MM-dd')) return;
            const [year, month, date] = key.split('-').map(Number);
            // The day changes, the time stays.
            onEventDrop?.(
                event,
                set(event.start, { year, month: month - 1, date }),
                isAllDay(event)
            );
        },
        onCancel: () => setDragged(null),
    });

    return (
        <div className="flex h-full flex-col overflow-y-auto rounded-xl border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800">
            <div className="grid shrink-0 grid-cols-7 border-b-2 border-gray-200 dark:border-gray-600">
                {Array.from({ length: 7 }, (_, day) => (
                    <div
                        key={day}
                        className="py-2 text-center text-xs font-bold capitalize text-gray-500 dark:text-gray-400"
                    >
                        {format(addDays(first, day), 'EEEEEE', { locale })}
                    </div>
                ))}
            </div>

            <div className="grid flex-1 auto-rows-[minmax(7rem,1fr)] grid-cols-7">
                {days.map((day) => {
                    const key = format(day, 'yyyy-MM-dd');
                    const dayEvents = sorted.filter((event) =>
                        isSameDay(event.start, day)
                    );
                    return (
                        <div
                            key={key}
                            data-calendar-day={key}
                            onClick={() => {
                                if (!drag.wasDragged()) onDayClick?.(day);
                            }}
                            className={`flex min-w-0 cursor-pointer flex-col gap-1 border-b border-r border-gray-100 p-1 dark:border-gray-700 ${
                                dragged?.day === key
                                    ? 'bg-blue-50 dark:bg-blue-900/30'
                                    : ''
                            }`}
                        >
                            <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center self-center rounded-full text-xs font-bold ${
                                    isToday(day)
                                        ? 'bg-blue-600 text-white'
                                        : isSameMonth(day, currentDate)
                                          ? 'text-gray-900 dark:text-gray-100'
                                          : 'text-gray-500 dark:text-gray-500'
                                }`}
                            >
                                {format(day, 'd')}
                            </span>
                            {dayEvents.slice(0, SHOWN).map((event) => (
                                <div
                                    key={event.id}
                                    role="button"
                                    tabIndex={0}
                                    title={event.title}
                                    onPointerDown={(pointer) => {
                                        if (event.type !== 'task') return;
                                        const box =
                                            pointer.currentTarget.getBoundingClientRect();
                                        drag.start(pointer, {
                                            event,
                                            grab: {
                                                x: pointer.clientX - box.left,
                                                y: pointer.clientY - box.top,
                                            },
                                            width: box.width,
                                        });
                                    }}
                                    onClick={(click) => {
                                        click.stopPropagation();
                                        if (!drag.wasDragged()) {
                                            onEventClick?.(event);
                                        }
                                    }}
                                    onKeyDown={(press) => {
                                        if (press.key === 'Enter') {
                                            onEventClick?.(event);
                                        }
                                    }}
                                    className={`${EVENT_CLASS} shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                                        event.type === 'task'
                                            ? 'cursor-grab'
                                            : ''
                                    } ${dragged?.event.id === event.id ? 'opacity-40' : ''}`}
                                    style={{
                                        backgroundColor:
                                            event.color || '#66757f',
                                    }}
                                >
                                    <EventText event={event} />
                                </div>
                            ))}
                            {dayEvents.length > SHOWN && (
                                <span className="px-1 text-xs font-bold text-gray-500 dark:text-gray-400">
                                    {`+${dayEvents.length - SHOWN} ${t('calendar.moreEvents', 'more')}`}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>

            {dragged && (
                <div
                    className={`${EVENT_CLASS} pointer-events-none fixed z-50 shadow-lg`}
                    style={{
                        backgroundColor: dragged.event.color,
                        width: dragged.width,
                        left: dragged.point.x - dragged.grab.x,
                        top: dragged.point.y - dragged.grab.y,
                    }}
                >
                    <EventText event={dragged.event} />
                </div>
            )}
        </div>
    );
};

export default CalendarMonthView;
