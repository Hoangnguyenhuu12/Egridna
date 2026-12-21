import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { Task } from '../../entities/Task';
import { TASK_STATUS, isTaskDone } from '../../constants/taskStatus';
import { SURFACE } from '../../constants/colorPalette';
import { useStore } from '../../store/useStore';
import {
    TASK_PANEL_DELETED_EVENT,
    TASK_PANEL_SAVED_EVENT,
    openTaskPanel,
} from '../../store/taskPanelStore';
import { clearStartHint, hasStartHint } from '../../utils/startHint';
import StartBubble from '../Shared/StartBubble';
import { useTaskDeletes } from '../../store/taskDeletes';
import { fetchPlanCandidates } from '../../utils/dailyPlanService';
import {
    createTask,
    skipTaskOccurrence,
    toggleTaskCompletion,
    updateTask,
} from '../../utils/tasksService';
import {
    focusAreaIdForTask,
    focusKey,
    focusScopeParams,
    mergeFocusTags,
    useFocus,
} from '../../utils/focus';
import { getTodayDateString } from '../../utils/dateUtils';
import {
    isHabitDoneForNow,
    isHabitForToday,
    isMeasurableHabit,
} from '../../utils/habitUtils';
import { useToast } from '../Shared/ToastContext';
import HabitCheckIn from '../Habits/HabitCheckIn';
import Tick from '../Shared/Tick';
import DailyGoal, { useWallet } from '../Rewards/DailyGoal';
import TodayCoinStrip from '../Rewards/TodayCoinStrip';
import Hedgehog from '../Shared/Hedgehog';
import NextUpCard from './NextUpCard';
import { coinsFor, pickNext } from './nextUp';
import { intlLocale } from './planUtils';
import { useDailyQuote } from './useDailyQuote';
import { useReadyMadeNames } from '../../hooks/useReadyMadeNames';

// Egridna: Today as a small goal, the one thing to do next, and then the rest
// of the day to tick off: habits, then tasks.
// No hours and no planning step; that page is still there and comes back with
// Settings > Features > Plan my day.

const isRecurring = (task: Task) =>
    !!task.recurrence_type && task.recurrence_type !== 'none';

const nameClass = (done: boolean) =>
    `min-w-0 flex-1 break-words text-left text-base ${
        done
            ? 'text-gray-400 line-through dark:text-gray-500'
            : 'text-gray-900 dark:text-gray-100'
    }`;

const rowClass = 'flex min-h-[56px] items-center gap-3 px-4 py-2';

const listClass = `${SURFACE.card} divide-y divide-gray-100 rounded-xl shadow-sm dark:divide-gray-700`;

const headingClass = 'mb-2 text-lg font-bold text-gray-500 dark:text-gray-400';

const TodayList: React.FC = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const wallet = useWallet();
    const focus = useFocus();
    const focusId = focusKey(focus);
    const quote = useDailyQuote(i18n.language);
    const { showErrorToast, showUndoToast } = useToast();
    const habitsEnabled = useStore(
        (state) => state.userSettingsStore.habitsEnabled
    );
    const { habits, loadHabits, logCompletion, removeTodayCompletion } =
        useStore((state) => state.habitsStore);
    const projects = useStore((state) => state.projectsStore.projects);
    const areas = useStore((state) => state.areasStore.areas);

    const [loadedTasks, setTasks] = useState<Task[] | null>(null);
    const [loadedOverdue, setOverdue] = useState<Task[]>([]);
    useReadyMadeNames(setTasks, setOverdue);
    // Without what was just deleted, until it is undone.
    const hidden = useTaskDeletes((state) => state.hidden);
    const tasks = useMemo(
        () => loadedTasks?.filter((task) => !hidden.has(task.uid!)) ?? null,
        [loadedTasks, hidden]
    );
    const overdue = loadedOverdue.filter((task) => !hidden.has(task.uid!));
    const [showOverdue, setShowOverdue] = useState(false);
    const [error, setError] = useState(false);
    const [busy, setBusy] = useState<string | null>(null);
    // Things put off with "Something else", in order.
    const [later, setLater] = useState<string[]>([]);
    const [draft, setDraft] = useState('');
    const [adding, setAdding] = useState(false);

    const fail = (err: unknown) => {
        console.error('Today could not save:', err);
        showErrorToast(
            t(
                'egridna.saveFailed',
                'Could not save. Check your connection and try again.'
            )
        );
    };

    // Tasks ticked since the page opened stay on the list, struck through.
    const load = useCallback(
        async (keepDone = true) => {
            try {
                const found = await fetchPlanCandidates(
                    undefined,
                    focusScopeParams(focus)
                );
                const isTask = (task: Task) => !task.habit_mode;
                const fresh = [
                    ...found.due_today,
                    ...found.tagged_today,
                    ...found.in_progress,
                ].filter(isTask);
                setOverdue(found.overdue.filter(isTask));
                setTasks((current) => {
                    const uids = new Set(fresh.map((task) => task.uid));
                    const ticked = (keepDone && current ? current : []).filter(
                        (task) => isTaskDone(task.status) && !uids.has(task.uid)
                    );
                    return [...fresh, ...ticked];
                });
                setError(false);
            } catch {
                setError(true);
            }
        },
        // focusId stands for focus, whose object changes on every save
        [focusId]
    );

    useEffect(() => {
        if (habitsEnabled) loadHabits();
    }, [habitsEnabled, loadHabits]);

    useEffect(() => {
        load(false);
        const onPanelChange = () => void load();
        window.addEventListener(TASK_PANEL_SAVED_EVENT, onPanelChange);
        window.addEventListener(TASK_PANEL_DELETED_EVENT, onPanelChange);
        return () => {
            window.removeEventListener(TASK_PANEL_SAVED_EVENT, onPanelChange);
            window.removeEventListener(TASK_PANEL_DELETED_EVENT, onPanelChange);
        };
    }, [load]);

    const todayHabits = useMemo(
        () =>
            habitsEnabled
                ? (habits as Task[]).filter((habit) => isHabitForToday(habit))
                : [],
        [habits, habitsEnabled]
    );

    const setTaskStatus = (uid: string | undefined, status: Task['status']) =>
        setTasks((current) =>
            (current ?? []).map((task) =>
                task.uid === uid ? { ...task, status } : task
            )
        );

    const toggleTask = async (task: Task) => {
        if (!task.uid) return;
        const before = task.status;
        setBusy(task.uid);
        setTaskStatus(
            task.uid,
            isTaskDone(before) ? TASK_STATUS.NOT_STARTED : TASK_STATUS.DONE
        );
        try {
            await toggleTaskCompletion(task.uid, task);
        } catch (err) {
            setTaskStatus(task.uid, before);
            fail(err);
        } finally {
            setBusy(null);
        }
    };

    const toggleHabit = async (habit: Task) => {
        if (!habit.uid) return;
        setBusy(habit.uid);
        try {
            if (isHabitDoneForNow(habit))
                await removeTodayCompletion(habit.uid);
            else await logCompletion(habit.uid);
        } catch (err) {
            fail(err);
        } finally {
            setBusy(null);
        }
    };

    const add = async (event: React.FormEvent) => {
        event.preventDefault();
        const name = draft.trim();
        if (!name || adding) return;
        setAdding(true);
        try {
            const project = projects.find(
                (p) => !!focus?.project_uid && p.uid === focus.project_uid
            );
            const created = await createTask({
                name,
                status: 'not_started',
                due_date: getTodayDateString(),
                project_id: project?.id,
                area_id: focusAreaIdForTask(focus, project?.uid, areas),
                tags: mergeFocusTags([], focus).map((tag) => ({ name: tag })),
            } as Task);
            setTasks((current) => [...(current ?? []), created]);
            setDraft('');
        } catch (err) {
            fail(err);
        } finally {
            setAdding(false);
        }
    };

    // Keeps the hour a late task was due at.
    const dueOn = (task: Task, date: string | null | undefined) =>
        updateTask(task.uid!, {
            due_date: date ? String(date).slice(0, 10) : null,
            due_time: task.due_has_time ? task.due_time : null,
        } as Partial<Task>);

    const runOverdue = async (work: () => Promise<void>) => {
        setBusy('overdue');
        try {
            await work();
        } catch (err) {
            fail(err);
        } finally {
            await load();
            setBusy(null);
        }
    };

    const moveToToday = (late: Task[]) =>
        runOverdue(async () => {
            await Promise.all(
                late.map((task) => dueOn(task, getTodayDateString()))
            );
            showUndoToast(
                t('egridna.today.moved', 'Moved to today.'),
                () =>
                    void runOverdue(async () => {
                        await Promise.all(
                            late.map((task) => dueOn(task, task.due_date))
                        );
                    })
            );
        });

    // A repeating task skips the missed day and carries on; a one-off task is
    // cancelled, not deleted.
    const drop = (task: Task) =>
        runOverdue(async () => {
            const repeats = isRecurring(task);
            if (repeats) await skipTaskOccurrence(task.uid!);
            else await updateTask(task.uid!, { status: TASK_STATUS.CANCELLED });
            showUndoToast(
                t('egridna.today.dropped', 'Dropped: {{name}}', {
                    name: task.name,
                }),
                () =>
                    void runOverdue(async () => {
                        if (repeats) await dueOn(task, task.due_date);
                        else
                            await updateTask(task.uid!, {
                                status: task.status,
                            });
                    })
            );
        });

    const dateLabel = new Intl.DateTimeFormat(intlLocale(i18n.language), {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    }).format(new Date(`${getTodayDateString()}T12:00:00`));

    const total = todayHabits.length + (tasks?.length ?? 0);
    const doneCount =
        todayHabits.filter((habit) => isHabitDoneForNow(habit)).length +
        (tasks ?? []).filter((task) => isTaskDone(task.status)).length;

    // The first thing done ends the pointing.
    const [hint, setHint] = useState(hasStartHint);
    useEffect(() => {
        if (hint && doneCount > 0) {
            clearStartHint();
            setHint(false);
        }
    }, [hint, doneCount]);

    // Waits for the tasks, so the card does not change under the finger.
    const next = tasks
        ? pickNext(
              todayHabits.filter((habit) => !isHabitDoneForNow(habit)),
              tasks.filter((task) => !isTaskDone(task.status)),
              later
          )
        : null;
    const nextIsHabit = !!next && todayHabits.includes(next);
    const nextProgress = nextIsHabit ? next.habit_progress : undefined;
    const nextCounted =
        nextIsHabit &&
        (isMeasurableHabit(next) || !!nextProgress?.multiple_per_day);
    const otherHabits = todayHabits.filter((habit) => habit !== next);
    const otherTasks = (tasks ?? []).filter((task) => task !== next);

    const renderHabit = (habit: Task) => {
        const done = isHabitDoneForNow(habit);
        const progress = habit.habit_progress;
        // Counted and measured habits need their own control until the goal
        // is met.
        const counted =
            isMeasurableHabit(habit) || !!progress?.multiple_per_day;
        return (
            <li key={habit.uid} className={rowClass}>
                <Tick
                    done={done}
                    label={habit.name}
                    disabled={busy === habit.uid || (counted && !done)}
                    onClick={() => toggleHabit(habit)}
                />
                <Link to={`/habit/${habit.uid}`} className={nameClass(done)}>
                    {habit.name}
                </Link>
                {counted && !done && (
                    <>
                        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">
                            {progress?.progress ?? 0}/{progress?.goal ?? 1}
                        </span>
                        <HabitCheckIn
                            habit={habit}
                            onCheckIn={(options) =>
                                logCompletion(
                                    habit.uid!,
                                    undefined,
                                    options
                                ).catch(fail)
                            }
                        />
                    </>
                )}
            </li>
        );
    };

    const renderTask = (task: Task) => {
        const done = isTaskDone(task.status);
        return (
            <li key={task.uid} className={rowClass}>
                <Tick
                    done={done}
                    label={task.name}
                    // A ticked repeating task has moved on to its next date.
                    disabled={busy === task.uid || (done && isRecurring(task))}
                    onClick={() => toggleTask(task)}
                />
                <button
                    type="button"
                    onClick={() => openTaskPanel(task.uid!)}
                    className={nameClass(done)}
                >
                    {task.name}
                </button>
                {task.due_has_time && task.due_time && !done && (
                    <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">
                        {task.due_time}
                    </span>
                )}
            </li>
        );
    };

    const renderOverdue = (task: Task) => (
        <li key={task.uid} className={rowClass}>
            <button
                type="button"
                onClick={() => openTaskPanel(task.uid!)}
                className={nameClass(false)}
            >
                {task.name}
            </button>
            <button
                type="button"
                disabled={busy === 'overdue'}
                onClick={() => moveToToday([task])}
                className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-700"
            >
                {t('egridna.today.doToday', 'Do today')}
            </button>
            <button
                type="button"
                disabled={busy === 'overdue'}
                onClick={() => drop(task)}
                className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-700"
            >
                {t('egridna.today.drop', 'Drop')}
            </button>
        </li>
    );

    const addLabel = t('egridna.today.add', 'Add something for today');

    return (
        <div className="w-full px-4 pb-10 pt-4 sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-page flex-col gap-5">
                <div className="flex min-h-11 flex-wrap items-baseline gap-x-2 pt-1">
                    <h2 className="text-2xl font-light">
                        {t('tasks.today', 'Today')},
                    </h2>
                    <span className="flex-1 text-lg font-light text-gray-500 dark:text-gray-400">
                        {dateLabel}
                    </span>
                </div>

                {quote && (
                    <p className="font-light text-gray-400 dark:text-gray-500">
                        {quote}
                    </p>
                )}

                {error && (
                    <div className="flex items-center gap-4">
                        <Hedgehog mood="limit" className="h-20 w-20" />
                        <p
                            role="alert"
                            className="text-red-600 dark:text-red-400"
                        >
                            {t('dailyPlan.loadError', 'Could not load today.')}
                        </p>
                    </div>
                )}

                {/* On a wide screen the day's goal stands beside the list. */}
                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-6">
                    {wallet?.daily && (
                        <div className="xl:sticky xl:top-0 xl:col-start-2 xl:row-start-1">
                            <DailyGoal
                                daily={wallet.daily}
                                streak={wallet.streak}
                            />
                        </div>
                    )}
                    <div className="flex min-w-0 flex-col gap-5 xl:col-start-1 xl:row-start-1">
                        {next && (
                            <NextUpCard
                                key={next.uid}
                                hint={hint}
                                name={next.name}
                                detail={
                                    nextCounted
                                        ? `${nextProgress?.progress ?? 0}/${nextProgress?.goal ?? 1}`
                                        : next.due_has_time
                                          ? next.due_time
                                          : null
                                }
                                coins={coinsFor(next, wallet?.defaults)}
                                disabled={busy !== null}
                                onDone={() =>
                                    nextIsHabit
                                        ? toggleHabit(next)
                                        : toggleTask(next)
                                }
                                onOpen={() =>
                                    nextIsHabit
                                        ? navigate(`/habit/${next.uid}`)
                                        : openTaskPanel(next.uid!)
                                }
                                onSkip={
                                    total - doneCount > 1
                                        ? () =>
                                              setLater((uids) => [
                                                  ...uids.filter(
                                                      (uid) => uid !== next.uid
                                                  ),
                                                  next.uid!,
                                              ])
                                        : undefined
                                }
                                control={
                                    nextCounted ? (
                                        <HabitCheckIn
                                            habit={next}
                                            size="lg"
                                            onCheckIn={(options) =>
                                                logCompletion(
                                                    next.uid!,
                                                    undefined,
                                                    options
                                                ).catch(fail)
                                            }
                                        />
                                    ) : undefined
                                }
                            />
                        )}

                        {tasks && total > 0 && doneCount === total && (
                            <div
                                className={`${SURFACE.card} flex flex-col items-center gap-3 rounded-2xl p-6`}
                            >
                                <Hedgehog mood="done" className="h-36 w-36" />
                                <p className="text-center text-lg font-medium text-gray-900 dark:text-gray-100">
                                    {t(
                                        'egridna.today.allDone',
                                        'All done for today. Go rest!'
                                    )}
                                </p>
                            </div>
                        )}

                        {otherHabits.length > 0 && (
                            <section>
                                <h3 className={headingClass}>
                                    {t('sidebar.habits', 'Habits')}
                                </h3>
                                <ul
                                    className={listClass}
                                    data-testid="today-habits"
                                >
                                    {otherHabits.map(renderHabit)}
                                </ul>
                            </section>
                        )}

                        {hint && tasks && total === 0 && (
                            <p className="-mb-1 ml-2">
                                <StartBubble>
                                    {t('egridna.welcome.start', 'Start')}
                                </StartBubble>
                            </p>
                        )}

                        <section>
                            <h3 className={headingClass}>
                                {t('tasks.title', 'Tasks')}
                            </h3>
                            <div className={listClass}>
                                {tasks === null && !error && (
                                    <p className="px-4 py-3 text-gray-500 dark:text-gray-400">
                                        {t('common.loading', 'Loading...')}
                                    </p>
                                )}
                                {otherTasks.length > 0 && (
                                    <ul
                                        className="divide-y divide-gray-100 dark:divide-gray-700"
                                        data-testid="today-tasks"
                                    >
                                        {otherTasks.map(renderTask)}
                                    </ul>
                                )}
                                <form onSubmit={add} className={rowClass}>
                                    <input
                                        value={draft}
                                        onChange={(e) =>
                                            setDraft(e.target.value)
                                        }
                                        maxLength={255}
                                        data-testid="today-add"
                                        aria-label={addLabel}
                                        placeholder={addLabel}
                                        className="min-w-0 flex-1 bg-transparent py-1 text-base text-gray-900 placeholder-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder-gray-500"
                                    />
                                    {draft.trim() && (
                                        <button
                                            type="submit"
                                            disabled={adding}
                                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                        >
                                            {t('capture.add', 'Add')}
                                        </button>
                                    )}
                                </form>
                            </div>
                        </section>

                        {overdue.length > 0 && (
                            <section>
                                <button
                                    type="button"
                                    aria-expanded={showOverdue}
                                    data-testid="today-overdue"
                                    onClick={() =>
                                        setShowOverdue((open) => !open)
                                    }
                                    className="flex min-h-[40px] items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                                >
                                    {t(
                                        'egridna.today.overdue',
                                        '{{total}} left from earlier days',
                                        { total: overdue.length }
                                    )}
                                    <ChevronDownIcon
                                        className={`h-4 w-4 transition-transform ${showOverdue ? 'rotate-180' : ''}`}
                                    />
                                </button>
                                {showOverdue && (
                                    <>
                                        <ul className={`${listClass} mt-2`}>
                                            {overdue.map(renderOverdue)}
                                        </ul>
                                        {overdue.length > 1 && (
                                            <button
                                                type="button"
                                                disabled={busy === 'overdue'}
                                                onClick={() =>
                                                    moveToToday(overdue)
                                                }
                                                className="mt-2 min-h-[40px] text-sm font-medium text-gray-700 hover:underline disabled:opacity-50 dark:text-gray-200"
                                            >
                                                {t(
                                                    'egridna.today.moveAll',
                                                    'Move them all to today'
                                                )}
                                            </button>
                                        )}
                                    </>
                                )}
                            </section>
                        )}

                        <TodayCoinStrip hideStreak />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TodayList;
