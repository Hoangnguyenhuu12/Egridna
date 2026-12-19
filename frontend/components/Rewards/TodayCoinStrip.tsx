import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../store/useStore';
import { SURFACE } from '../../constants/colorPalette';
import RewardIcon, { CoinIcon, StreakIcon } from './RewardIcon';
import {
    COINS_CHANGED_EVENT,
    CoinWallet,
    fetchWallet,
} from '../../utils/rewardsService';

// Egridna: the top of the Today page. Coins, today's earnings, the level bar
// and the habits with the longest running streaks.

interface TodayCoinStripProps {
    // Set by a page that shows the streaks itself.
    hideStreaks?: boolean;
}

const TodayCoinStrip: React.FC<TodayCoinStripProps> = ({ hideStreaks }) => {
    const { t } = useTranslation();
    const [wallet, setWallet] = useState<CoinWallet | null>(null);
    // Egridna: how coins work, shown until the first coin is earned and
    // behind the ? button after that.
    const [showHelp, setShowHelp] = useState(false);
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

    const streaks =
        habitsEnabled && !hideStreaks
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
    const isNew = wallet.lifetime_earned === 0;
    const helpOpen = isNew || showHelp;
    const target = wallet.target;
    const missing = target ? Math.max(0, target.cost - wallet.balance) : 0;

    return (
        <div
            data-testid="today-coin-strip"
            className={`${SURFACE.card} rounded-xl p-4 flex flex-wrap items-center gap-x-6 gap-y-3`}
        >
            <Link to="/rewards" className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-amber-600 dark:text-amber-300 tabular-nums">
                    <CoinIcon className="h-6 w-6 align-[-4px]" />{' '}
                    {wallet.balance}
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

            {!isNew && (
                <button
                    type="button"
                    onClick={() => setShowHelp((v) => !v)}
                    aria-expanded={showHelp}
                    aria-label={t('rewards.howItWorks', 'How coins work')}
                    title={t('rewards.howItWorks', 'How coins work')}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
                    data-testid="coin-help-toggle"
                >
                    ?
                </button>
            )}

            {target && (
                <Link
                    to="/rewards"
                    data-testid="coin-target"
                    className="rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 px-2.5 py-1 text-xs font-medium"
                >
                    <RewardIcon
                        icon={target.icon}
                        className="h-4 w-4 align-[-3px]"
                    />{' '}
                    {target.name} ·{' '}
                    {missing > 0
                        ? t('rewards.targetMissing', '{{count}} coins to go', {
                              count: missing,
                          })
                        : t('rewards.targetReady', 'ready to buy')}
                </Link>
            )}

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
                            <StreakIcon className="h-4 w-4 align-[-3px]" />{' '}
                            {habit.habit_current_streak} · {habit.name}
                        </li>
                    ))}
                </ul>
            )}
            {helpOpen && (
                <p
                    className="basis-full text-sm text-gray-600 dark:text-gray-300"
                    data-testid="coin-help"
                >
                    {t('rewards.howItWorksText', {
                        low: wallet.defaults.low,
                        medium: wallet.defaults.medium,
                        high: wallet.defaults.high,
                        needed,
                        defaultValue:
                            'Finish a task to earn coins: {{low}} for low priority, {{medium}} for medium, {{high}} for high. Every coin you earn also fills the level bar; {{needed}} takes you to the next level. Spend coins on rewards you set yourself on the Rewards page.',
                    })}{' '}
                    <Link
                        to="/rewards"
                        className="font-medium underline underline-offset-2"
                    >
                        {t('rewards.openRewards', 'Open Rewards')}
                    </Link>
                </p>
            )}
        </div>
    );
};

export default TodayCoinStrip;
