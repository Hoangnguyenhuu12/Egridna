import { addDays, addMinutes, differenceInMinutes, startOfDay } from 'date-fns';
import { Task } from '../../entities/Task';
import { isTaskCompleted } from '../../constants/taskStatus';

// Egridna: tasks and connected calendars as the boxes the calendar draws.
export interface CalendarEvent {
    id: string;
    title: string;
    start: Date;
    end: Date;
    type: 'task' | 'event';
    // A task with a day but no time sits in the row above the hours.
    allDay?: boolean;
    color?: string;
    taskUid?: string;
    // The box is the task's "later" date instead of its due date.
    defer?: boolean;
}

export const DAY_MINUTES = 24 * 60;
export const SNAP_MINUTES = 15;
// What the box of a task without an estimate takes up.
export const DEFAULT_MINUTES = 60;
// Within the bounds of estimated_minutes on the server.
export const MIN_MINUTES = 15;
export const MAX_MINUTES = 720;

const TASK_COLOR = '#4b7f2e';
const DEFER_COLOR = '#9a5b00';

export const isAllDay = (event: CalendarEvent): boolean =>
    !!event.allDay ||
    differenceInMinutes(event.end, event.start) >= DAY_MINUTES;

/** A wall-clock moment from YYYY-MM-DD and an optional HH:mm. */
const moment = (date: string, time?: string | null): Date => {
    const [year, month, day] = date.slice(0, 10).split('-').map(Number);
    const [hours, minutes] = (time || '00:00').split(':').map(Number);
    return new Date(year, month - 1, day, hours, minutes);
};

export const tasksToEvents = (tasks: Task[]): CalendarEvent[] =>
    tasks.flatMap((task) => {
        if (isTaskCompleted(task.status)) return [];
        const shared = {
            title: task.original_name || task.name,
            type: 'task' as const,
            taskUid: task.uid,
        };
        const events: CalendarEvent[] = [];
        if (task.defer_until) {
            const start = new Date(task.defer_until);
            events.push({
                ...shared,
                id: `task-defer-${task.id}`,
                start,
                end: addMinutes(start, DEFAULT_MINUTES),
                color: DEFER_COLOR,
                defer: true,
            });
        }
        if (task.due_date) {
            const time = task.due_has_time ? task.due_time : null;
            const start = moment(task.due_date, time);
            events.push({
                ...shared,
                id: `task-${task.id}`,
                start,
                end: time
                    ? addMinutes(
                          start,
                          task.estimated_minutes || DEFAULT_MINUTES
                      )
                    : addDays(start, 1),
                allDay: !time,
                color: TASK_COLOR,
            });
        }
        return events;
    });

export interface Segment {
    event: CalendarEvent;
    // Minutes from the start of the day.
    from: number;
    to: number;
    column: number;
    columns: number;
    isLast: boolean;
}

/** The boxes of one day, those that overlap side by side. One that runs past
 * midnight goes on at the top of the next day. */
export const layoutDay = (events: CalendarEvent[], day: Date): Segment[] => {
    const dayStart = startOfDay(day);
    const dayEnd = addDays(dayStart, 1);
    const segments: Segment[] = events
        .filter(
            (event) =>
                !isAllDay(event) &&
                event.start < dayEnd &&
                (event.end > dayStart || event.start >= dayStart)
        )
        .map((event) => ({
            event,
            from: Math.max(0, differenceInMinutes(event.start, dayStart)),
            to: Math.min(DAY_MINUTES, differenceInMinutes(event.end, dayStart)),
            column: 0,
            columns: 1,
            isLast: event.end <= dayEnd,
        }))
        .sort((a, b) => a.from - b.from || b.to - a.to);

    // Short boxes are drawn half an hour tall, so they count as that long.
    const bottom = (segment: Segment) =>
        Math.max(segment.to, segment.from + 30);
    let group: Segment[] = [];
    let groupEnd = 0;
    const close = () => {
        const columns = Math.max(0, ...group.map((s) => s.column)) + 1;
        group.forEach((segment) => (segment.columns = columns));
        group = [];
        groupEnd = 0;
    };
    for (const segment of segments) {
        if (segment.from >= groupEnd) close();
        const taken = group
            .filter((other) => bottom(other) > segment.from)
            .map((other) => other.column);
        while (taken.includes(segment.column)) segment.column += 1;
        group.push(segment);
        groupEnd = Math.max(groupEnd, bottom(segment));
    }
    close();
    return segments;
};

export const snap = (minutes: number): number =>
    Math.round(minutes / SNAP_MINUTES) * SNAP_MINUTES;
