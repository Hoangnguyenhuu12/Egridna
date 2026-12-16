import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../store/useStore';
import { SURFACE } from '../../constants/colorPalette';
import {
    COINS_CHANGED_EVENT,
    CoinWallet,
    fetchWallet,
} from '../../utils/rewardsService';

// Egridna: the top of the Today page. Coins, today's earnings, the level bar
// and the habits with the longest running streaks.

const TodayCoinStrip: React.FC = () => {
    const { t } = useTranslation();
    const [wallet, setWallet] = useState<CoinWallet | null>(null);
    const habitsEnabled = useStore(
        (state) => state.userSettingsStore.habitsEnabled
    );
    const { habits, loadHabits } = useStore((state) => state.habitsStore);

    const refresh = useCallback(() => {
        fetchWallet()
            .then(setWallet)
            .catch(() => undefined);
    }, []);

    useEffect(() => {
        refresh();
        const onChange = () => window.setTimeout(refresh, 400);
        window.addEventListener(COINS_CHANGED_EVENT, onChange);
        return () => window.removeEventListener(COINS_CHANGED_EVENT, onChange);
    }, [refresh]);

    useEffect(() => {
        if (habitsEnabled) loadHabits();
    }, [habitsEnabled, loadHabits]);

    const streaks = habitsEnabled
        ? habits
              .filter(
                  (habit) =>
                      habit.habit_polarity !== 'quit' &&
                      (habit.habit_current_streak ?? 0) > 0
              )
              .sort(
                  (a, b) =>
                      (b.habit_current_streak ?? 0) -
                      (a.habit_current_streak ?? 0)
              )
              .slice(0, 3)
        : [];

    if (!wallet) return null;
    const { level, current, needed } = wallet.level;
    const percent = Math.min(100, Math.round((current / needed) * 100));

    return (
        <div
            data-testid="today-coin-strip"
            className={`${SURFACE.card} rounded-xl p-4 flex flex-wrap items-center gap-x-6 gap-y-3`}
        >
            <Link to="/rewards" className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-amber-600 dark:text-amber-300 tabular-nums">
                    🪙 {wallet.balance}
                </span>
                <span className="text-sm text-green-600 dark:text-green-400 tabular-nums">
                    {t('rewards.todayEarned', '+{{count}} today', {
                        count: wallet.today.earned,
                    })}
                </span>
            </Link>

            <div className="flex-1 min-w-[12rem]">
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                    <span className="font-semibold text-gray-700 dark:text-gray-200">
                        {t('rewards.level', 'Level {{level}}', { level })}
                    </span>
                    <span className="tabular-nums">
                        {current}/{needed}
                    </span>
                </div>
                <div
                    className="h-2 rounded-full bg-gray-200 dark:bg-gray-600"
                    role="progressbar"
                    aria-label={t(
                        'rewards.levelProgress',
                        'Progress to the next level'
                    )}
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className="h-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
                        style={{ width: `${percent}%` }}
                    />
                </div>
            </div>

            {streaks.length > 0 && (
                <ul
                    className="flex flex-wrap gap-2"
                    aria-label={t('rewards.streaks', 'Streaks')}
                >
                    {streaks.map((habit) => (
                        <li
                            key={habit.uid}
                            className="rounded-full bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-2.5 py-1 text-xs font-medium"
                        >
                            🔥 {habit.habit_current_streak} · {habit.name}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default TodayCoinStrip;
