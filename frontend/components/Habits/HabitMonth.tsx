import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { Task } from '../../entities/Task';
import { ACCENT } from '../../constants/colorPalette';
import { formatMonthYear, getIntlLocale } from '../../utils/dateUtils';
import {
    DayTotals,
    dayFraction,
    isQuitHabit,
    isScheduledOn,
    toDayKey,
    weekdayLabel,
} from '../../utils/habitUtils';

interface HabitMonthProps {
    habit: Task;
    // Any day in the month shown
    month: Date;
    // The first day with history, as YYYY-MM-DD
    firstDay?: string;
    totals: Map<string, DayTotals>;
    firstDayOfWeek: number;
    selectedKey: string | null;
    loading?: boolean;
    onSelect: (date: Date) => void;
    onMonthChange: (month: Date) => void;
}

// Egridna: one month of check-ins as a calendar. Clicking a day opens it in
// the day panel.
const HabitMonth: React.FC<HabitMonthProps> = ({
    habit,
    month,
    firstDay,
    totals,
    firstDayOfWeek,
    selectedKey,
    loading,
    onSelect,
    onMonthChange,
}) => {
    const { t } = useTranslation();
    const quit = isQuitHabit(habit);
    const todayKey = toDayKey(new Date());
    const year = month.getFullYear();
    const index = month.getMonth();
    const monthKey = toDayKey(new Date(year, index, 1)).slice(0, 7);
    const createdKey = habit.created_at
        ? toDayKey(new Date(habit.created_at))
        : todayKey;
    const blanks = (new Date(year, index, 1).getDay() - firstDayOfWeek + 7) % 7;
    const days = Array.from(
        { length: new Date(year, index + 1, 0).getDate() },
        (_, i) => new Date(year, index, i + 1)
    );

    const renderDay = (date: Date) => {
        const key = toDayKey(date);
        const day = totals.get(key);
        const future = key > todayKey;
        let fill = 0;
        let fillClass = ACCENT.bg;
        let state = '';
        if (quit) {
            if (day && day.checkIns > 0) {
                fill = 1;
                fillClass = 'bg-red-400 dark:bg-red-500';
                state = t('habits.slip', 'Slip');
            } else if (key >= createdKey && !future) {
                fill = 0.6;
                state = t('habits.clean', 'Clean');
            }
        } else if (day && day.checkIns > 0) {
            fill = 0.3 + dayFraction(habit, day) * 0.7;
            state = t('habits.doneForPeriod', 'Done for now');
        } else if (day?.skipped) {
            state = t('habits.skipped', 'Skipped');
        } else if (!isScheduledOn(habit, date)) {
            state = t('habits.dayOff', 'Day off');
        }
        const solid = fill >= 0.6;
        const label = date.toLocaleDateString(getIntlLocale(), {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
        });
        return (
            <button
                key={key}
                type="button"
                disabled={future}
                aria-pressed={selectedKey === key}
                aria-label={state ? `${label}: ${state}` : label}
                onClick={() => onSelect(date)}
                className={`relative mx-auto flex h-10 w-10 items-center justify-center overflow-hidden rounded-full text-sm tabular-nums ${
                    solid
                        ? 'text-white dark:text-gray-900'
                        : 'text-gray-700 dark:text-gray-200'
                } ${
                    selectedKey === key
                        ? 'ring-2 ring-gray-900 dark:ring-gray-100'
                        : key === todayKey
                          ? 'ring-1 ring-gray-400 dark:ring-gray-500'
                          : ''
                } ${future ? 'opacity-30' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
                {fill > 0 && (
                    <span
                        aria-hidden="true"
                        className={`absolute inset-0 ${fillClass}`}
                        style={{ opacity: fill }}
                    />
                )}
                <span className="relative">{date.getDate()}</span>
            </button>
        );
    };

    const arrow =
        'flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 dark:text-gray-400 dark:hover:bg-gray-700';

    return (
        <div className={loading ? 'animate-pulse' : ''}>
            <div className="mb-3 flex items-center justify-between">
                <button
                    type="button"
                    aria-label={t('egridna.previousMonth', 'Previous month')}
                    disabled={!!firstDay && monthKey <= firstDay.slice(0, 7)}
                    onClick={() => onMonthChange(new Date(year, index - 1, 1))}
                    className={arrow}
                >
                    <ChevronLeftIcon className="h-4 w-4" />
                </button>
                <h3 className="text-sm font-semibold capitalize text-gray-800 dark:text-gray-100">
                    {formatMonthYear(month)}
                </h3>
                <button
                    type="button"
                    aria-label={t('egridna.nextMonth', 'Next month')}
                    disabled={monthKey >= todayKey.slice(0, 7)}
                    onClick={() => onMonthChange(new Date(year, index + 1, 1))}
                    className={arrow}
                >
                    <ChevronRightIcon className="h-4 w-4" />
                </button>
            </div>
            <div className="grid grid-cols-7 gap-y-1">
                {Array.from({ length: 7 }, (_, i) => (
                    <span
                        key={i}
                        className="pb-1 text-center text-xs text-gray-400 dark:text-gray-500"
                    >
                        {weekdayLabel((firstDayOfWeek + i) % 7)}
                    </span>
                ))}
                {Array.from({ length: blanks }, (_, i) => (
                    <span key={`blank-${i}`} />
                ))}
                {days.map(renderDay)}
            </div>
        </div>
    );
};

export default HabitMonth;
