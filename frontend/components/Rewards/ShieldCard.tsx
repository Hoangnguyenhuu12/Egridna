import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SURFACE } from '../../constants/colorPalette';
import { CoinWallet, buyShield } from '../../utils/rewardsService';
import { useToast } from '../Shared/ToastContext';
import { CoinIcon, ShieldIcon } from './RewardIcon';

interface ShieldCardProps {
    streak: CoinWallet['streak'];
    balance: number;
}

// Egridna: buys a shield, which keeps the streak through one missed day.
const ShieldCard: React.FC<ShieldCardProps> = ({ streak, balance }) => {
    const { t } = useTranslation();
    const { showErrorToast } = useToast();
    const [busy, setBusy] = useState(false);
    const { shields, shield_max: max, shield_cost: cost } = streak;
    const full = shields >= max;
    const missing = Math.max(0, cost - balance);

    const buy = async () => {
        setBusy(true);
        try {
            await buyShield();
        } catch {
            showErrorToast(
                t(
                    'egridna.streak.buyError',
                    'Could not buy the shield. Try again.'
                )
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <section
            data-testid="shield-card"
            className={`${SURFACE.card} mb-6 flex items-center gap-3 rounded-xl p-4`}
        >
            <ShieldIcon className="h-8 w-8" />
            <div className="min-w-0 flex-1">
                <div className="font-medium dark:text-white">
                    {t('egridna.streak.shield', 'Streak shield')}{' '}
                    <span className="tabular-nums text-gray-500 dark:text-gray-400">
                        {shields}/{max}
                    </span>
                </div>
                <div className="text-sm text-amber-600 dark:text-amber-300">
                    <CoinIcon className="h-4 w-4 align-[-3px]" /> {cost}
                    {!full && missing > 0 && (
                        <span className="text-gray-500 dark:text-gray-400">
                            {' · '}
                            {t(
                                'rewards.needMore',
                                'You need {{count}} more coins',
                                { count: missing }
                            )}
                        </span>
                    )}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                    {t(
                        'egridna.streak.shieldHint',
                        'Keeps your streak when you miss a day. One comes free every {{n}} days.',
                        { n: streak.shield_every }
                    )}
                </div>
            </div>
            <button
                type="button"
                onClick={buy}
                disabled={busy || full || missing > 0}
                aria-label={t('egridna.streak.buy', 'Buy a shield')}
                className="px-3 py-1.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:bg-transparent dark:disabled:bg-transparent disabled:text-gray-400 dark:disabled:text-gray-500 disabled:ring-1 disabled:ring-gray-300 dark:disabled:ring-gray-600 disabled:cursor-not-allowed"
            >
                {full
                    ? t('egridna.streak.full', 'Full')
                    : t('rewards.redeem', 'Buy')}
            </button>
        </section>
    );
};

export default ShieldCard;
