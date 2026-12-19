import React from 'react';
import { getAssetPath } from '../../config/paths';
import {
    COIN_ICON,
    DARK_ICONS,
    REWARD_ICONS,
    STREAK_ICON,
    rewardIconKey,
} from '../../constants/rewardIcons';

// Egridna: Twemoji pictures. They only decorate the text next to them, so
// screen readers skip them.
interface IconProps {
    className?: string;
}

const Twemoji: React.FC<IconProps & { file: string }> = ({
    file,
    className = 'h-5 w-5',
}) => (
    <img
        src={getAssetPath(`twemoji/${file}.svg`)}
        alt=""
        draggable={false}
        className={`inline-block shrink-0 ${
            DARK_ICONS.includes(file) ? 'dark:brightness-[2.5]' : ''
        } ${className}`}
    />
);

export const CoinIcon: React.FC<IconProps> = ({ className }) => (
    <Twemoji file={COIN_ICON} className={className} />
);

export const StreakIcon: React.FC<IconProps> = ({ className }) => (
    <Twemoji file={STREAK_ICON} className={className} />
);

const RewardIcon: React.FC<IconProps & { icon?: string | null }> = ({
    icon,
    className,
}) => (
    <Twemoji file={REWARD_ICONS[rewardIconKey(icon)]} className={className} />
);

export default RewardIcon;
