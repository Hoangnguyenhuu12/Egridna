// Egridna: icons from Twemoji, under CC-BY 4.0, which asks for the credit shown
// on the About page: https://github.com/jdecked/twemoji
// Each value is a file in public/twemoji. Rewards store the key in their icon
// column.

export const COIN_ICON = '1fa99';

export const STREAK_ICON = '1f525';

export const REWARD_ICONS = {
    gift: '1f380',
    phone: '1f4f1',
    game: '1f3ae',
    video: '1f4fa',
    snack: '1f36a',
    drink: '1f9cb',
    food: '1f35c',
    arcade: '1f579',
    movie: '1f3ac',
    friends: '1f465',
    shopping: '1f6cd',
    bigGift: '1f381',
    sleep: '1f634',
    music: '1f3b5',
    book: '1f4da',
    sport: '26bd',
    travel: '2708',
    party: '1f389',
    icecream: '1f366',
    headphones: '1f3a7',
} as const;

// Almost black pictures, drawn lighter in dark mode so they can be seen.
export const DARK_ICONS: readonly string[] = [
    REWARD_ICONS.game,
    REWARD_ICONS.headphones,
];

export type RewardIconKey = keyof typeof REWARD_ICONS;

export const DEFAULT_REWARD_ICON: RewardIconKey = 'gift';

// Rewards made before this set was added have an emoji instead.
const FROM_EMOJI: Record<string, RewardIconKey> = {
    '📱': 'phone',
    '🎮': 'game',
    '🕹️': 'arcade',
    '📺': 'video',
    '🍿': 'snack',
    '🍪': 'snack',
    '🧋': 'drink',
    '☕': 'drink',
    '🍜': 'food',
    '🍕': 'food',
    '🎬': 'movie',
    '🧑‍🤝‍🧑': 'friends',
    '🛍️': 'shopping',
    '😴': 'sleep',
    '🎵': 'music',
    '📚': 'book',
    '🍦': 'icecream',
    '🎁': 'bigGift',
};

export const rewardIconKey = (
    icon: string | null | undefined
): RewardIconKey =>
    icon && icon in REWARD_ICONS
        ? (icon as RewardIconKey)
        : (FROM_EMOJI[icon ?? ''] ?? DEFAULT_REWARD_ICON);
