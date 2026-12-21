import React, { useEffect, useRef, useState } from 'react';
import {
    addDays,
    addMinutes,
    differenceInMinutes,
    format,
    isSameDay,
    isToday,
    startOfDay,
    Locale,
} from 'date-fns';
import { useTranslation } from 'react-i18next';
import { DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import {
    CalendarEvent,
    DAY_MINUTES,
    DEFAULT_MINUTES,
    MAX_MINUTES,
    MIN_MINUTES,
    SNAP_MINUTES,
    isAllDay,
    layoutDay,
    snap,
} from './calendarEvents';

export interface CalendarGridProps {
    events: CalendarEvent[];
    locale?: Locale; // Egridna: month and day names in the user's language
    onEventClick?: (event: CalendarEvent) => void;
    /** Moved to another time, or to a whole day. */
    onEventDrop?: (event: CalendarEvent, start: Date, allDay: boolean) => void;
    onEventResize?: (event: CalendarEvent, minutes: number) => void;
    onSlotClick?: (start: Date, allDay: boolean) => void;
    onDayClick?: (day: Date) => void;
}

const HOUR_HEIGHT = 48;
const MIN_HEIGHT = 24;
const LINE_HEIGHT = 15;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
// Near the top or bottom edge a drag scrolls the hours.
const EDGE = 48;

const toPixels = (minutes: number) => (minutes / 60) * HOUR_HEIGHT;

interface Dragged {
    event: CalendarEvent;
    // Where on the box it was taken, in minutes from its start.
    grab: number;
    resize: boolean;
}

const CalendarTimeGrid: React.FC<CalendarGridProps & { days: Date[] }> = ({
    days,
    events,
    locale,
    onEventClick,
    onEventDrop,
    onEventResize,
    onSlotClick,
    onDayClick,
}) => {
    const { t } = useTranslation();
    const scroller = useRef<HTMLDivElement>(null);
    const head = useRef<HTMLDivElement>(null);
    const body = useRef<HTMLDivElement>(null);
    // The box as it would land, drawn over the one being dragged.
    const [preview, setPreview] = useState<CalendarEvent | null>(null);
    const [now, setNow] = useState(new Date());
    const daysKey = days.map((day) => format(day, 'yyyy-MM-dd')).join();

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60000);
        return () => window.clearInterval(timer);
    }, []);

    // Open on the hours that matter: around now, or the morning.
    useEffect(() => {
        if (!scroller.current) return;
        const current = new Date();
        const hour = days.some((day) => isToday(day))
            ? Math.max(0, current.getHours() - 1)
            : 7;
        scroller.current.scrollTop = hour * HOUR_HEIGHT;
    }, [daysKey]);

    /** The day and minute under the pointer, and whether it is in the
     * whole-day row. */
    const locate = ({ x, y }: DragPoint) => {
        const grid = body.current!.getBoundingClientRect();
        const width = grid.width / days.length || 1;
        const day = Math.floor((x - grid.left) / width);
        const minute = ((y - grid.top) / HOUR_HEIGHT) * 60;
        return {
            day: Math.min(days.length - 1, Math.max(0, day)),
            minute: Math.min(DAY_MINUTES, Math.max(0, minute)),
            allDay: y < head.current!.getBoundingClientRect().bottom,
        };
    };

    const scrollAtEdge = ({ y }: DragPoint) => {
        const box = scroller.current!;
        const top = head.current!.getBoundingClientRect().bottom;
        const { bottom } = box.getBoundingClientRect();
        if (y > bottom - EDGE) box.scrollTop += 12;
        else if (y > top && y < top + EDGE) box.scrollTop -= 12;
    };

    const landing = (
        { event, grab, resize }: Dragged,
        point: DragPoint
    ): CalendarEvent => {
        const { day, minute, allDay } = locate(point);
        const at = day * DAY_MINUTES + minute;
        const origin = startOfDay(days[0]);
        if (resize) {
            const length = snap(at) - differenceInMinutes(event.start, origin);
            return {
                ...event,
                end: addMinutes(
                    event.start,
                    Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, length))
                ),
            };
        }
        if (allDay && !event.defer) {
            const start = addDays(origin, day);
            return { ...event, start, end: addDays(start, 1), allDay: true };
        }
        const length = isAllDay(event)
            ? DEFAULT_MINUTES
            : differenceInMinutes(event.end, event.start);
        const minutes = Math.min(
            days.length * DAY_MINUTES - SNAP_MINUTES,
            Math.max(0, snap(at - grab))
        );
        const start = addMinutes(
            addDays(origin, Math.floor(minutes / DAY_MINUTES)),
            minutes % DAY_MINUTES
        );
        return {
            ...event,
            start,
            end: addMinutes(start, length),
            allDay: false,
        };
    };

    const drag = usePointerDrag<Dragged>({
        onMove: (item, point) => {
            scrollAtEdge(point);
            setPreview(landing(item, point));
        },
        onEnd: (item, point) => {
            setPreview(null);
            const next = landing(item, point);
            if (item.resize) {
                if (next.end.getTime() !== item.event.end.getTime()) {
                    onEventResize?.(
                        item.event,
                        differenceInMinutes(next.end, next.start)
                    );
                }
            } else if (
                next.start.getTime() !== item.event.start.getTime() ||
                isAllDay(next) !== isAllDay(item.event)
            ) {
                onEventDrop?.(item.event, next.start, isAllDay(next));
            }
        },
        onCancel: () => setPreview(null),
    });

    const take = (
        pointer: React.PointerEvent,
        event: CalendarEvent,
        resize = false
    ) => {
        if (event.type !== 'task') return;
        pointer.stopPropagation();
        const { day, minute } = locate({
            x: pointer.clientX,
            y: pointer.clientY,
        });
        const box = pointer.currentTarget.getBoundingClientRect();
        const grab = isAllDay(event)
            ? ((pointer.clientY - box.top) / HOUR_HEIGHT) * 60
            : day * DAY_MINUTES +
              minute -
              differenceInMinutes(event.start, startOfDay(days[0]));
        drag.start(pointer, { event, grab, resize }, resize);
    };

    const times = (event: CalendarEvent) =>
        `${format(event.start, 'HH:mm')} – ${format(event.end, 'HH:mm')}`;

    const boxProps = (event: CalendarEvent) => ({
        role: 'button',
        tabIndex: 0,
        title: isAllDay(event)
            ? event.title
            : `${event.title}, ${times(event)}`,
        onPointerDown: (pointer: React.PointerEvent) => take(pointer, event),
        onClick: (click: React.MouseEvent) => {
            click.stopPropagation();
            if (!drag.wasDragged()) onEventClick?.(event);
        },
        onKeyDown: (key: React.KeyboardEvent) => {
            if (key.key !== 'Enter' && key.key !== ' ') return;
            key.preventDefault();
            onEventClick?.(event);
        },
    });

    const columns = {
        gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
    };
    const boxClass =
        'rounded-lg text-left text-xs font-bold text-white overflow-hidden select-none [-webkit-touch-callout:none] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400';
    const eventClass = (event: CalendarEvent) =>
        `${boxClass} ${event.type === 'task' ? 'cursor-grab' : 'cursor-default'} ${
            preview?.id === event.id ? 'opacity-40' : ''
        }`;
    const previewClass = `${boxClass} ring-2 ring-inset ring-white/60`;
    const color = (event: CalendarEvent) => event.color || '#66757f';

    return (
        <div
            ref={scroller}
            data-testid="calendar-grid"
            className="relative h-full overflow-y-auto rounded-xl border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800"
        >
            <div
                ref={head}
                className="sticky top-0 z-20 border-b-2 border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800"
            >
                <div className="flex">
                    <div className="w-12 shrink-0" />
                    <div className="grid flex-1" style={columns}>
                        {days.map((day) => (
                            <button
                                key={day.toISOString()}
                                type="button"
                                onClick={() => onDayClick?.(day)}
                                className="flex flex-col items-center gap-0.5 border-l border-gray-100 py-2 dark:border-gray-700"
                            >
                                <span className="text-xs font-bold capitalize text-gray-500 dark:text-gray-400">
                                    {format(
                                        day,
                                        days.length === 1 ? 'EEEE' : 'EEEEEE',
                                        { locale }
                                    )}
                                </span>
                                <span
                                    className={`flex h-8 w-8 items-center justify-center rounded-full text-base font-extrabold ${
                                        isToday(day)
                                            ? 'bg-blue-600 text-white'
                                            : 'text-gray-900 dark:text-gray-100'
                                    }`}
                                >
                                    {format(day, 'd')}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex border-t border-gray-100 dark:border-gray-700">
                    <div className="w-12 shrink-0 py-1.5 text-center text-[11px] leading-tight text-gray-500 dark:text-gray-400">
                        {t('calendar.allDay', 'All day')}
                    </div>
                    <div
                        className="grid max-h-28 flex-1 overflow-y-auto"
                        style={columns}
                    >
                        {days.map((day) => (
                            <div
                                key={day.toISOString()}
                                onClick={() => {
                                    if (drag.wasDragged()) return;
                                    onSlotClick?.(startOfDay(day), true);
                                }}
                                className="flex min-h-[2rem] min-w-0 flex-col gap-1 border-l border-gray-100 p-1 dark:border-gray-700"
                            >
                                {events
                                    .filter(
                                        (event) =>
                                            isAllDay(event) &&
                                            isSameDay(event.start, day)
                                    )
                                    .map((event) => (
                                        <div
                                            key={event.id}
                                            {...boxProps(event)}
                                            className={`${eventClass(event)} shrink-0 truncate px-2 py-1`}
                                            style={{
                                                backgroundColor: color(event),
                                            }}
                                        >
                                            {event.title}
                                        </div>
                                    ))}
                                {preview &&
                                    isAllDay(preview) &&
                                    isSameDay(preview.start, day) && (
                                        <div
                                            className={`${previewClass} shrink-0 truncate px-2 py-1`}
                                            style={{
                                                backgroundColor: color(preview),
                                            }}
                                        >
                                            {preview.title}
                                        </div>
                                    )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="flex">
                <div className="w-12 shrink-0">
                    {HOURS.map((hour) => (
                        <div
                            key={hour}
                            className="relative"
                            style={{ height: HOUR_HEIGHT }}
                        >
                            {hour > 0 && (
                                <span className="absolute -top-2 right-2 text-[11px] text-gray-500 dark:text-gray-400">
                                    {`${String(hour).padStart(2, '0')}:00`}
                                </span>
                            )}
                        </div>
                    ))}
                </div>
                <div
                    ref={body}
                    className="relative grid flex-1"
                    style={columns}
                >
                    {days.map((day) => (
                        <div
                            key={day.toISOString()}
                            data-testid={`calendar-day-${format(day, 'yyyy-MM-dd')}`}
                            onClick={(click) => {
                                if (drag.wasDragged()) return;
                                const { minute } = locate({
                                    x: click.clientX,
                                    y: click.clientY,
                                });
                                // The half hour under the pointer.
                                const half = Math.floor(minute / 30) * 30;
                                onSlotClick?.(
                                    addMinutes(
                                        startOfDay(day),
                                        Math.min(DAY_MINUTES - 30, half)
                                    ),
                                    false
                                );
                            }}
                            className="relative min-w-0 cursor-pointer border-l border-gray-100 dark:border-gray-700"
                            style={{ height: 24 * HOUR_HEIGHT }}
                        >
                            {HOURS.map((hour) => (
                                <div
                                    key={hour}
                                    className="border-b border-gray-100 dark:border-gray-700"
                                    style={{ height: HOUR_HEIGHT }}
                                />
                            ))}
                            {layoutDay(events, day).map((segment) => {
                                const { event, from, to } = segment;
                                const height = Math.max(
                                    toPixels(to - from),
                                    MIN_HEIGHT
                                );
                                const roomy = height >= 40;
                                return (
                                    <div
                                        key={event.id}
                                        {...boxProps(event)}
                                        className={`${eventClass(event)} absolute border border-white px-1.5 py-0.5 leading-tight dark:border-gray-800`}
                                        style={{
                                            backgroundColor: color(event),
                                            top: toPixels(from),
                                            height,
                                            left: `${(100 / segment.columns) * segment.column}%`,
                                            width: `${100 / segment.columns}%`,
                                        }}
                                    >
                                        {/* As many lines as leave room for the time. */}
                                        <div
                                            className={
                                                roomy
                                                    ? 'line-clamp-3 break-words'
                                                    : 'truncate'
                                            }
                                            style={
                                                roomy
                                                    ? {
                                                          WebkitLineClamp:
                                                              Math.max(
                                                                  1,
                                                                  Math.floor(
                                                                      (height -
                                                                          6) /
                                                                          LINE_HEIGHT
                                                                  ) - 1
                                                              ),
                                                      }
                                                    : undefined
                                            }
                                        >
                                            {event.title}
                                        </div>
                                        {roomy && (
                                            <div className="truncate font-normal">
                                                {times(event)}
                                            </div>
                                        )}
                                        {segment.isLast &&
                                            event.type === 'task' &&
                                            !event.defer &&
                                            onEventResize && (
                                                <div
                                                    data-testid="calendar-resize"
                                                    onPointerDown={(pointer) =>
                                                        take(
                                                            pointer,
                                                            event,
                                                            true
                                                        )
                                                    }
                                                    className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize touch-none"
                                                />
                                            )}
                                    </div>
                                );
                            })}
                            {preview &&
                                layoutDay([preview], day).map(
                                    ({ from, to }) => (
                                        <div
                                            key="preview"
                                            data-testid="calendar-preview"
                                            className={`${previewClass} pointer-events-none absolute inset-x-0 z-10 px-1.5 py-0.5 leading-tight shadow-lg`}
                                            style={{
                                                backgroundColor: color(preview),
                                                top: toPixels(from),
                                                height: Math.max(
                                                    toPixels(to - from),
                                                    MIN_HEIGHT
                                                ),
                                            }}
                                        >
                                            <div>{times(preview)}</div>
                                            <div className="truncate">
                                                {preview.title}
                                            </div>
                                        </div>
                                    )
                                )}
                            {isSameDay(day, now) && (
                                <div
                                    className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-red-500"
                                    style={{
                                        top: toPixels(
                                            now.getHours() * 60 +
                                                now.getMinutes()
                                        ),
                                    }}
                                />
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default CalendarTimeGrid;
