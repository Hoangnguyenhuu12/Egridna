import fs from 'fs';
import path from 'path';
import {
    COIN_ICON,
    REWARD_ICONS,
    STREAK_ICON,
    rewardIconKey,
} from '../../../constants/rewardIcons';

describe('reward icons', () => {
    it('has a picture file for every icon', () => {
        for (const file of [
            COIN_ICON,
            STREAK_ICON,
            ...Object.values(REWARD_ICONS),
        ]) {
            const svg = path.join(
                process.cwd(),
                'public/twemoji',
                `${file}.svg`
            );
            expect(fs.existsSync(svg)).toBe(true);
        }
    });

    it('reads keys and older emoji, and falls back to the default', () => {
        expect(rewardIconKey('drink')).toBe('drink');
        expect(rewardIconKey('🎁')).toBe('bigGift');
        expect(rewardIconKey(null)).toBe('gift');
        expect(rewardIconKey('?')).toBe('gift');
    });
});
