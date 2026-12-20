import React from 'react';
import { useTranslation } from 'react-i18next';
import { CoinWallet } from '../../utils/rewardsService';
import { ShieldIcon, StreakIcon } from './RewardIcon';

// Egridna: the one streak of the whole app, and the shields that guard it. The
// flame is grey until something is finished today.
const StreakBadge: React.FC<{ streak: CoinWallet['streak'] }> = ({
    streak,
}) => {
    const { t } = useTranslation();
    const { days, done_today: lit, shields } = streak;
    return (
        <div
            data-testid="streak-badge"
            className="flex flex-wrap items-center gap-x-4 xl:justify-center xl:text-base gap-y-1 text-sm text-gray-700 dark:text-gray-200"
        >
            <span className="flex items-center gap-1.5 font-semibold tabular-nums">
                <StreakIcon
                    className={`h-5 w-5 ${lit ? '' : 'opacity-50 grayscale'}`}
                />
                {days > 0
                    ? t('egridna.streak.days', 'Streak: {{n}}', { n: days })
                    : t('egridna.streak.start', 'Finish 1 to start a streak')}
            </span>
            {shields > 0 && (
                <span className="flex items-center gap-1.5 tabular-nums">
                    <ShieldIcon className="h-5 w-5" />
                    {t('egridna.streak.shields', 'Shields: {{n}}', {
                        n: shields,
                    })}
                </span>
            )}
            {streak.saved_yesterday && (
                <span className="basis-full text-xs text-gray-500 dark:text-gray-400">
                    {t(
                        'egridna.streak.saved',
                        'A shield kept your streak yesterday.'
                    )}
                </span>
            )}
        </div>
    );
};

export default StreakBadge;
