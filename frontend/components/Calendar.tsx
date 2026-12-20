import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Task } from '../entities/Task';
import { Project } from '../entities/Project';
import { createTask, updateTask } from '../utils/tasksService';
import {
    CalendarFeed,
    CalendarRangeEvent,
    fetchCalendarEventsRange,
    fetchCalendarFeeds,
    updateCalendarFeed,
} from '../utils/calendarFeedsService';
import CalendarFeedsManager from './CalendarFeeds/CalendarFeedsManager';
import { useToast } from './Shared/ToastContext';
import {
    ChevronLeftIcon,
    ChevronRightIcon,
    XMarkIcon,
    Cog6ToothIcon,
} from '@heroicons/react/24/outline';
import {
    format,
    addWeeks,
    addDays,
    startOfMonth,
    startOfWeek,
    endOfMonth,
    subDays,
} from 'date-fns';
import { el, enUS, es, ja, uk, de, vi } from 'date-fns/locale';
import CalendarMonthView from './Calendar/CalendarMonthView';
import CalendarWeekView from './Calendar/CalendarWeekView';
import CalendarDayView from './Calendar/CalendarDayView';
import { useFirstDayOfWeek } from './Calendar/useFirstDayOfWeek';
import CalendarNewTask from './Calendar/CalendarNewTask';
import {
    CalendarEvent,
    DEFAULT_MINUTES,
    tasksToEvents,
} from './Calendar/calendarEvents';
import { fetchProjects } from '../utils/projectsService';
import { getApiPath } from '../config/paths';
import {
    TASK_PANEL_DELETED_EVENT,
    TASK_PANEL_SAVED_EVENT,
    openTaskPanel,
} from '../store/taskPanelStore';
import { useReadyMadeNames } from '../hooks/useReadyMadeNames';

const getLocale = (language: string) => {
    switch (language) {
        case 'el':
            return el;
        case 'es':
            return es;
        case 'jp':
            return ja;
        case 'ua':
            return uk;
        case 'de':
            return de;
        case 'vi': // Egridna
            return vi;
        default:
            return enUS;
    }
};

const localDate = (day: string, minute = 0) => {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date, 0, minute);
};

const feedEventToCalendarEvent = (event: CalendarRangeEvent): CalendarEvent => {
    const start = localDate(event.date, event.start_minute ?? 0);
    const end = event.all_day
        ? localDate(event.date, 24 * 60)
        : localDate(event.date, event.end_minute ?? event.start_minute ?? 0);
    return {
        id: `feed-${event.feed_uid}-${event.uid}-${event.date}-${event.start_minute ?? 'all-day'}`,
        title: event.title || event.feed_name,
        start,
        end,
        type: 'event',
        allDay: event.all_day,
        color: event.color || '#66757f',
    };
};

const Calendar: React.FC = () => {
    const { t, i18n } = useTranslation();
    const { showErrorToast } = useToast();
    const [currentDate, setCurrentDate] = useState(new Date());
    // Seven columns do not fit a phone.
    const [view, setView] = useState<'month' | 'week' | 'day'>(() =>
        window.innerWidth < 640 ? 'day' : 'week'
    );
    const [isLoadingTasks, setIsLoadingTasks] = useState(true);
    const [allTasks, setAllTasks] = useState<Task[]>([]);
    useReadyMadeNames(setAllTasks);
    const events = useMemo(() => tasksToEvents(allTasks), [allTasks]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [slot, setSlot] = useState<{ start: Date; allDay: boolean } | null>(
        null
    );
    const closeSlot = useCallback(() => setSlot(null), []);
    const [feeds, setFeeds] = useState<CalendarFeed[]>([]);
    const [feedsLoading, setFeedsLoading] = useState(true);
    const [feedEvents, setFeedEvents] = useState<CalendarRangeEvent[]>([]);
    const [feedErrors, setFeedErrors] = useState<string[]>([]);
    const [isManagerOpen, setIsManagerOpen] = useState(false);

    const locale = getLocale(i18n.language);

    useEffect(() => {
        fetchCalendarFeeds()
            .then(setFeeds)
            .catch(() =>
                showErrorToast(
                    t('profile.calendars.loadError', 'Could not load calendars')
                )
            )
            .finally(() => setFeedsLoading(false));
    }, []);

    // Month, week and day views all draw from one month-sized window (padded
    // a week each side), so paging within a month never refetches.
    const visibleMonth = format(currentDate, 'yyyy-MM');
    const feedUidsKey = feeds.map((feed) => feed.uid).join(',');

    useEffect(() => {
        if (!feedUidsKey) {
            setFeedEvents([]);
            setFeedErrors([]);
            return;
        }
        let cancelled = false;
        const monthStart = startOfMonth(currentDate);
        fetchCalendarEventsRange(
            format(subDays(monthStart, 7), 'yyyy-MM-dd'),
            format(addDays(endOfMonth(monthStart), 7), 'yyyy-MM-dd')
        )
            .then((data) => {
                if (cancelled) return;
                setFeedEvents(data.events);
                setFeedErrors(data.errors.map((error) => error.feed_uid));
            })
            .catch(() => {
                if (cancelled) return;
                setFeedEvents([]);
                setFeedErrors(feedUidsKey.split(','));
            });
        return () => {
            cancelled = true;
        };
    }, [visibleMonth, feedUidsKey]);

    const shownFeedUids = new Set(
        feeds.filter((feed) => feed.show_on_calendar).map((feed) => feed.uid)
    );
    const calendarEvents = [
        ...events,
        ...feedEvents
            .filter((event) => shownFeedUids.has(event.feed_uid))
            .map(feedEventToCalendarEvent),
    ];
    const failedFeedNames = feeds
        .filter(
            (feed) => feed.show_on_calendar && feedErrors.includes(feed.uid)
        )
        .map((feed) => feed.name);

    const toggleFeed = async (feed: CalendarFeed) => {
        const apply = (value: boolean) =>
            setFeeds((current) =>
                current.map((f) =>
                    f.uid === feed.uid ? { ...f, show_on_calendar: value } : f
                )
            );
        const next = !feed.show_on_calendar;
        apply(next);
        try {
            await updateCalendarFeed(feed.uid, { show_on_calendar: next });
        } catch {
            apply(!next);
            showErrorToast(
                t(
                    'profile.calendars.toggleError',
                    'Could not update that calendar'
                )
            );
        }
    };

    const loadTasks = useCallback(async () => {
        try {
            const response = await fetch(
                getApiPath('tasks?type=calendar&status=active'),
                { credentials: 'include' }
            );
            if (!response.ok) throw new Error('Failed to load tasks');
            const data = await response.json();
            const tasks = Array.isArray(data) ? data : data?.tasks;
            setAllTasks(Array.isArray(tasks) ? tasks : []);
        } catch {
            showErrorToast(
                t('calendar.loadError', 'Could not load your tasks')
            );
        } finally {
            setIsLoadingTasks(false);
        }
    }, [showErrorToast, t]);

    useEffect(() => {
        void loadTasks();
        fetchProjects()
            .then((list) => setProjects(Array.isArray(list) ? list : []))
            .catch(() => setProjects([]));
    }, []);

    // Changed or deleted in the side panel.
    useEffect(() => {
        const reload = () => void loadTasks();
        window.addEventListener(TASK_PANEL_SAVED_EVENT, reload);
        window.addEventListener(TASK_PANEL_DELETED_EVENT, reload);
        return () => {
            window.removeEventListener(TASK_PANEL_SAVED_EVENT, reload);
            window.removeEventListener(TASK_PANEL_DELETED_EVENT, reload);
        };
    }, [loadTasks]);

    const navigateView = (direction: 'prev' | 'next') => {
        setCurrentDate((prev) => {
            if (view === 'month') {
                const newDate = new Date(prev);
                if (direction === 'prev') {
                    newDate.setMonth(prev.getMonth() - 1);
                } else {
                    newDate.setMonth(prev.getMonth() + 1);
                }
                return newDate;
            } else if (view === 'week') {
                return direction === 'prev'
                    ? addWeeks(prev, -1)
                    : addWeeks(prev, 1);
            } else {
                return direction === 'prev'
                    ? addDays(prev, -1)
                    : addDays(prev, 1);
            }
        });
    };

    const goToToday = () => setCurrentDate(new Date());

    const openDay = (day: Date) => {
        setCurrentDate(day);
        setView('day');
    };

    const handleEventClick = (event: CalendarEvent) => {
        if (event.taskUid) openTaskPanel(event.taskUid);
    };

    // Shows the change at once and puts it back if the server says no.
    const change = async (uid: string, data: Partial<Task>) => {
        const before = allTasks.find((task) => task.uid === uid);
        const replace = (next: (task: Task) => Task) =>
            setAllTasks((tasks) =>
                tasks.map((task) => (task.uid === uid ? next(task) : task))
            );
        replace((task) => ({
            ...task,
            ...data,
            ...('due_time' in data && { due_has_time: !!data.due_time }),
        }));
        try {
            await updateTask(uid, data);
        } catch {
            if (before) replace(() => before);
            showErrorToast(
                t('calendar.moveError', 'Could not save the change')
            );
        }
    };

    const handleEventDrop = (
        event: CalendarEvent,
        start: Date,
        allDay: boolean
    ) => {
        if (!event.taskUid) return;
        void change(
            event.taskUid,
            event.defer
                ? { defer_until: start.toISOString() }
                : {
                      due_date: format(start, 'yyyy-MM-dd'),
                      due_time: allDay ? null : format(start, 'HH:mm'),
                  }
        );
    };

    const handleEventResize = (event: CalendarEvent, minutes: number) => {
        if (!event.taskUid) return;
        void change(event.taskUid, { estimated_minutes: minutes });
    };

    // Something added on a day of a trip most likely belongs to the trip.
    const projectOfDay = (day: Date): number | null => {
        const key = format(day, 'yyyy-MM-dd');
        const ids = new Set(
            allTasks
                .filter((task) => task.due_date?.slice(0, 10) === key)
                .map((task) => task.project_id)
                .filter((id): id is number => !!id)
        );
        return ids.size === 1 ? [...ids][0] : null;
    };

    const handleCreate = async (name: string, projectId: number | null) => {
        if (!slot) return;
        try {
            await createTask({
                name,
                status: 'not_started',
                due_date: format(slot.start, 'yyyy-MM-dd'),
                due_time: slot.allDay ? null : format(slot.start, 'HH:mm'),
                estimated_minutes: slot.allDay ? null : DEFAULT_MINUTES,
                ...(projectId && { project_id: projectId }),
            } as Task);
            setSlot(null);
            await loadTasks();
        } catch {
            showErrorToast(t('calendar.createError', 'Could not add the task'));
        }
    };

    // A week may belong to two months.
    const weekStart = startOfWeek(currentDate, {
        weekStartsOn: useFirstDayOfWeek(),
    });
    const period = [
        ...new Set(
            (view === 'week'
                ? [weekStart, addDays(weekStart, 6)]
                : [currentDate]
            ).map((day) => format(day, 'MMMM yyyy', { locale }))
        ),
    ].join(' – ');

    const gridProps = {
        currentDate,
        events: calendarEvents,
        locale,
        onEventClick: handleEventClick,
        onEventDrop: handleEventDrop,
        onEventResize: handleEventResize,
        onSlotClick: (start: Date, allDay: boolean) =>
            setSlot({ start, allDay }),
        onDayClick: openDay,
    };

    return (
        <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 pt-4">
            <div className="w-full max-w-page mx-auto flex-1 flex flex-col min-h-0">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                    <div>
                        <h2 className="text-2xl font-light dark:text-white">
                            {t('sidebar.calendar')}
                        </h2>
                        <span className="text-sm text-gray-400 dark:text-gray-500">
                            {period}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* View selector */}
                        <div className="flex rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5 border border-gray-200 dark:border-gray-600">
                            {(['month', 'week', 'day'] as const).map(
                                (viewType) => (
                                    <button
                                        key={viewType}
                                        onClick={() => setView(viewType)}
                                        className={`px-3 max-sm:px-2 py-1.5 text-sm font-medium capitalize rounded-md transition-all duration-150 ${
                                            view === viewType
                                                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                        }`}
                                    >
                                        {t(`calendar.${viewType}`)}
                                    </button>
                                )
                            )}
                        </div>

                        {/* Navigation */}
                        <button
                            onClick={() => navigateView('prev')}
                            className="p-2 rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 hover:shadow-sm transition-all"
                        >
                            <ChevronLeftIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                        </button>

                        <button
                            onClick={goToToday}
                            className="px-3 py-1.5 text-sm font-medium bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                        >
                            {t('calendar.today')}
                        </button>

                        <button
                            onClick={() => navigateView('next')}
                            className="p-2 rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 hover:shadow-sm transition-all"
                        >
                            <ChevronRightIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                        </button>
                    </div>
                </div>

                {/* Calendars: show or hide each connected calendar */}
                <div className="flex flex-wrap items-center gap-2 mb-4">
                    {feeds.map((feed) => (
                        <button
                            key={feed.uid}
                            type="button"
                            role="switch"
                            aria-checked={feed.show_on_calendar}
                            onClick={() => void toggleFeed(feed)}
                            title={
                                feed.show_on_calendar
                                    ? t(
                                          'calendar.hideCalendar',
                                          'Hide {{name}}',
                                          {
                                              name: feed.name,
                                          }
                                      )
                                    : t(
                                          'calendar.showCalendar',
                                          'Show {{name}}',
                                          {
                                              name: feed.name,
                                          }
                                      )
                            }
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm transition-colors ${
                                feed.show_on_calendar
                                    ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100'
                                    : 'bg-transparent text-gray-400 line-through hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-gray-800'
                            }`}
                        >
                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{
                                    backgroundColor: feed.show_on_calendar
                                        ? feed.color || '#66757f'
                                        : 'transparent',
                                    boxShadow: `inset 0 0 0 2px ${feed.color || '#66757f'}`,
                                }}
                            />
                            {feed.name}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => setIsManagerOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200 transition-colors"
                    >
                        <Cog6ToothIcon className="h-4 w-4" />
                        {t('calendar.manageCalendars', 'Calendars')}
                    </button>
                    {failedFeedNames.length > 0 && (
                        <span className="text-xs text-amber-600 dark:text-amber-400">
                            {t(
                                'calendar.feedError',
                                'Could not load: {{names}}',
                                { names: failedFeedNames.join(', ') }
                            )}
                        </span>
                    )}
                </div>

                {/* Loading indicator */}
                {isLoadingTasks && (
                    <div className="text-center py-3 px-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800 mb-3">
                        <span className="text-sm text-blue-600 dark:text-blue-400">
                            {t('calendar.loadingTasks')}
                        </span>
                    </div>
                )}

                {/* Calendar view */}
                <div className="flex-1 overflow-hidden min-h-0">
                    {view === 'month' && <CalendarMonthView {...gridProps} />}
                    {view === 'week' && <CalendarWeekView {...gridProps} />}
                    {view === 'day' && <CalendarDayView {...gridProps} />}
                </div>

                {isManagerOpen && (
                    <CalendarsModal
                        feeds={feeds}
                        loading={feedsLoading}
                        onFeedsChange={(update) => setFeeds(update)}
                        onClose={() => setIsManagerOpen(false)}
                    />
                )}

                {slot && (
                    <CalendarNewTask
                        start={slot.start}
                        allDay={slot.allDay}
                        locale={locale}
                        projects={projects}
                        projectId={projectOfDay(slot.start)}
                        onSave={handleCreate}
                        onClose={closeSlot}
                    />
                )}
            </div>
        </div>
    );
};

interface CalendarsModalProps {
    feeds: CalendarFeed[];
    loading: boolean;
    onFeedsChange: (update: (feeds: CalendarFeed[]) => CalendarFeed[]) => void;
    onClose: () => void;
}

const CalendarsModal: React.FC<CalendarsModalProps> = ({
    feeds,
    loading,
    onFeedsChange,
    onClose,
}) => {
    const { t } = useTranslation();

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-40 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={t('calendar.manageCalendars', 'Calendars')}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-start justify-between p-5 pb-2">
                    <div className="pr-3">
                        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                            {t('calendar.manageCalendars', 'Calendars')}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'calendar.manageDescription',
                                'Connect read-only calendars and choose which ones appear here. Egridna never changes them.'
                            )}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('calendar.close', 'Close')}
                        className="shrink-0 p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <XMarkIcon className="w-4 h-4" />
                    </button>
                </div>
                <div className="p-5 pt-3">
                    <CalendarFeedsManager
                        feeds={feeds}
                        loading={loading}
                        onFeedsChange={onFeedsChange}
                    />
                </div>
            </div>
        </div>
    );
};

export default Calendar;
