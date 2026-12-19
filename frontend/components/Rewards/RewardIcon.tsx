import React from 'react';
import {
    COIN_ICON_PATH,
    REWARD_ICONS,
    STREAK_ICON_PATH,
    rewardIconKey,
} from '../../constants/rewardIcons';

// Egridna: Material Symbols drawn in the text color. They only decorate the
// text next to them, so screen readers skip them.
interface IconProps {
    className?: string;
}

const Symbol: React.FC<IconProps & { path: string }> = ({
    path,
    className = 'h-5 w-5',
}) => (
    <svg
        viewBox="0 -960 960 960"
        fill="currentColor"
        aria-hidden="true"
        className={`inline-block shrink-0 ${className}`}
    >
        <path d={path} />
    </svg>
);

export const CoinIcon: React.FC<IconProps> = ({ className }) => (
    <Symbol path={COIN_ICON_PATH} className={className} />
);

export const StreakIcon: React.FC<IconProps> = ({ className }) => (
    <Symbol path={STREAK_ICON_PATH} className={className} />
);

const RewardIcon: React.FC<IconProps & { icon?: string | null }> = ({
    icon,
    className,
}) => <Symbol path={REWARD_ICONS[rewardIconKey(icon)]} className={className} />;

export default RewardIcon;
