import React from 'react';
import { Task } from '../../entities/Task';
import { FireIcon, BellIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import {
    formatHabitTarget,
    habitAccentStyle,
    isHabitCompletedInPeriod,
    isQuitHabit,
    periodNoun,
} from '../../utils/habitUtils';
import HabitCheckIn from './HabitCheckIn';
import { ACCENT, SURFACE } from '../../constants/colorPalette';
import HabitProgressBar from './HabitProgressBar';

interface HabitCardProps {
    habit: Task;
    onCheckIn: (habit: Task, options?: { value?: number }) => Promise<void>;
    onOpen: (habit: Task) => void;
}

const HabitCard: React.FC<HabitCardProps> = ({ habit, onCheckIn, onOpen }) => {
    const { t } = useTranslation();
    const quit = isQuitHabit(habit);

    const done = isHabitCompletedInPeriod(habit);
    const streak = habit.habit_current_streak ?? 0;

    const { goal = 1 } = habit.habit_progress ?? {};

    return (
        <div
            className={`rounded-xl shadow-sm flex flex-col overflow-hidden cursor-pointer hover:shadow-md transition-shadow ${
                done ? `${ACCENT.surface} ${SURFACE.outline}` : SURFACE.card
            }`}
            onClick={() => onOpen(habit)}
            style={habitAccentStyle(habit)}
        >
            <div className={`h-1 ${ACCENT.bg}`} aria-hidden="true" />
            <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                    <h3
                        className={`flex items-baseline gap-2 text-base font-bold leading-snug break-words ${
                            done
                                ? ACCENT.text
                                : 'text-gray-800 dark:text-gray-100'
                        }`}
                    >
                        <span
                            className={`shrink-0 w-2.5 h-2.5 rounded-full ${ACCENT.bg}`}
                            aria-hidden="true"
                        />
                        <span className="min-w-0">{habit.name}</span>
                    </h3>
                    <p className="flex items-center gap-1.5 text-sm mt-1 text-gray-500 dark:text-gray-400">
                        {quit && (
                            <span className="px-1.5 py-px rounded bg-red-50 dark:bg-red-950/50 text-red-500 dark:text-red-400 text-xs font-medium uppercase tracking-wide">
                                {t('habits.quit', 'Quit')}
                            </span>
                        )}
                        <span className="truncate">
                            {formatHabitTarget(t, habit)}
                        </span>
                        {habit.habit_reminder_time && (
                            <span className="flex items-center gap-0.5 shrink-0">
                                <BellIcon className="h-3 w-3" />
                                {habit.habit_reminder_time}
                            </span>
                        )}
                    </p>
                </div>
                <HabitCheckIn
                    habit={habit}
                    onCheckIn={(options) => onCheckIn(habit, options)}
                />
            </div>

            {!quit && goal > 1 && (
                <div className="px-5 pb-3">
                    <HabitProgressBar habit={habit} />
                </div>
            )}

            <p
                className={`mt-auto flex items-center gap-1.5 px-5 pb-4 text-sm font-bold tabular-nums ${
                    streak > 0
                        ? 'text-gray-800 dark:text-gray-100'
                        : 'text-gray-500 dark:text-gray-400'
                }`}
            >
                <FireIcon
                    className={`h-5 w-5 ${streak > 0 ? '' : 'opacity-50 grayscale'}`}
                />
                {streak}{' '}
                {quit
                    ? t('habits.stats.clean', 'clean {{unit}}', {
                          unit: periodNoun(t, habit, streak),
                      })
                    : periodNoun(t, habit, streak)}
            </p>
        </div>
    );
};

export default HabitCard;
