import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CoinIcon } from './RewardIcon';
import { COINS_CHANGED_EVENT, fetchWallet } from '../../utils/rewardsService';

// Egridna: the coin balance in the top bar. When the balance goes up it
// shows a short "+N" burst, which is the celebration for finishing a task.

interface Burst {
    id: number;
    amount: number;
}

const CoinBadge: React.FC = () => {
    const { t } = useTranslation();
    const [balance, setBalance] = useState<number | null>(null);
    const [bursts, setBursts] = useState<Burst[]>([]);
    const previous = useRef<number | null>(null);
    const timer = useRef<number | undefined>(undefined);

    const refresh = useCallback(async () => {
        try {
            const wallet = await fetchWallet();
            const before = previous.current;
            previous.current = wallet.balance;
            setBalance(wallet.balance);
            if (before !== null && wallet.balance !== before) {
                const burst = {
                    id: Date.now(),
                    amount: wallet.balance - before,
                };
                setBursts((list) => [...list, burst]);
                window.setTimeout(() => {
                    setBursts((list) => list.filter((b) => b.id !== burst.id));
                }, 1600);
            }
        } catch {
            // The badge is extra; a failed refresh just keeps the old number.
        }
    }, []);

    useEffect(() => {
        refresh();
        // Coins are credited just after the task saves, so wait a moment.
        const onChange = () => {
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(refresh, 400);
        };
        window.addEventListener(COINS_CHANGED_EVENT, onChange);
        window.addEventListener('focus', onChange);
        return () => {
            window.clearTimeout(timer.current);
            window.removeEventListener(COINS_CHANGED_EVENT, onChange);
            window.removeEventListener('focus', onChange);
        };
    }, [refresh]);

    return (
        <Link
            to="/rewards"
            data-testid="coin-badge"
            title={t('rewards.coinsTitle', 'Your coins')}
            aria-label={t('rewards.coinsLabel', {
                defaultValue: '{{count}} coins',
                count: balance ?? 0,
            })}
            className="relative flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 px-3 py-1.5 max-md:h-11 text-sm font-semibold hover:bg-amber-200 dark:hover:bg-amber-900/70 transition-colors"
        >
            <CoinIcon className="h-[18px] w-[18px]" />
            <span className="tabular-nums">{balance ?? '…'}</span>
            {bursts.map((burst) => (
                <span
                    key={burst.id}
                    aria-hidden="true"
                    className={`egridna-coin-burst absolute left-1/2 -top-1 pointer-events-none text-sm font-bold ${
                        burst.amount > 0
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                    }`}
                >
                    {burst.amount > 0 ? `+${burst.amount}` : burst.amount}
                </span>
            ))}
        </Link>
    );
};

export default CoinBadge;
