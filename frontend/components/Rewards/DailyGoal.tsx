import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SURFACE } from '../../constants/colorPalette';
import {
    COINS_CHANGED_EVENT,
    CoinWallet,
    fetchWallet,
} from '../../utils/rewardsService';
import Hedgehog, { HedgehogMood } from '../Shared/Hedgehog';
import DailyGiftDialog from './DailyGiftDialog';
import RewardIcon from './RewardIcon';
import StreakBadge from './StreakBadge';
import { useReadyMadeNames } from '../../hooks/useReadyMadeNames';

// Egridna: the small goal of the day. Finish a few things, open a gift.

export function useWallet(): CoinWallet | null {
    const [wallet, setWallet] = useState<CoinWallet | null>(null);
    useReadyMadeNames(setWallet);
    const refresh = useCallback(() => {
        fetchWallet()
            .then(setWallet)
            .catch(() => undefined);
    }, []);

    useEffect(() => {
        refresh();
        // The server adds the coins just after it saves the task.
        let timer: number | undefined;
        const onChange = () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(refresh, 400);
        };
        window.addEventListener(COINS_CHANGED_EVENT, onChange);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener(COINS_CHANGED_EVENT, onChange);
        };
    }, [refresh]);

    return wallet;
}

interface DailyGoalProps {
    daily: CoinWallet['daily'];
    streak?: CoinWallet['streak'];
}

const DailyGoal: React.FC<DailyGoalProps> = ({ daily, streak }) => {
    const { t } = useTranslation();
    const { done, goal, gift, claimed } = daily;
    const [open, setOpen] = useState(false);
    const before = useRef(done);
    const ready = done >= goal && !claimed;

    // The screen comes up by itself only when the goal is reached here, not
    // when the page is opened again later.
    useEffect(() => {
        if (ready && before.current < goal) setOpen(true);
        before.current = done;
    }, [done, goal, ready]);

    const shown = Math.min(done, goal);
    const line = claimed
        ? t('egridna.goal.claimed', "Today's gift is open. See you tomorrow!")
        : ready
          ? t('egridna.goal.ready', 'You did it! Open your gift.')
          : t(
                'egridna.goal.progress',
                '{{done}}/{{goal}} done. Finish {{goal}} to open the gift.',
                { done: shown, goal }
            );

    const mood: HedgehogMood = claimed
        ? 'sleepy'
        : ready
          ? 'done'
          : shown > 0
            ? 'working'
            : 'idle';

    return (
        <section
            data-testid="daily-goal"
            aria-label={t('egridna.goal.title', "Today's goal")}
            className={`${SURFACE.card} flex items-center gap-4 rounded-xl p-4 xl:flex-col xl:gap-3 xl:p-5 xl:text-center`}
        >
            <Hedgehog
                mood={mood}
                className="h-24 w-24 -my-2 -ml-2 xl:m-0 xl:h-40 xl:w-40"
            />
            <div className="min-w-0 flex-1 xl:w-full">
                {streak && <StreakBadge streak={streak} />}
                <p className="mb-2 mt-1 text-sm xl:mb-3 xl:text-base text-gray-700 dark:text-gray-200">
                    {line}
                </p>
                <div
                    role="progressbar"
                    aria-label={t('egridna.goal.title', "Today's goal")}
                    aria-valuenow={shown}
                    aria-valuemin={0}
                    aria-valuemax={goal}
                    className="h-3.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-600"
                >
                    <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-500"
                        style={{ width: `${(shown / goal) * 100}%` }}
                    />
                </div>
            </div>
            {ready ? (
                <button
                    type="button"
                    data-testid="daily-gift"
                    onClick={() => setOpen(true)}
                    aria-label={t('egridna.goal.open', 'Open the gift')}
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-amber-100 hover:bg-amber-200 motion-safe:animate-bounce dark:bg-amber-900/40 dark:hover:bg-amber-900/60"
                >
                    <RewardIcon icon="bigGift" className="h-9 w-9" />
                </button>
            ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center">
                    <RewardIcon
                        icon="bigGift"
                        className={`h-9 w-9 ${claimed ? 'opacity-40' : ''}`}
                    />
                </span>
            )}
            {open && (
                <DailyGiftDialog
                    goal={goal}
                    gift={gift}
                    onClose={() => setOpen(false)}
                />
            )}
        </section>
    );
};

export default DailyGoal;
