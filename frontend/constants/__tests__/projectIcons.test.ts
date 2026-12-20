import fs from 'fs';
import path from 'path';
import {
    PROJECT_ICONS,
    iconEmoji,
    projectIcon,
    suggestProjectIcons,
} from '../projectIcons';

describe('project icons', () => {
    it('has a picture for every icon, each listed once', () => {
        const folder = path.join(__dirname, '../../../public/twemoji');
        expect(
            PROJECT_ICONS.filter(
                (file) => !fs.existsSync(path.join(folder, `${file}.svg`))
            )
        ).toEqual([]);
        expect(new Set(PROJECT_ICONS).size).toBe(PROJECT_ICONS.length);
    });

    it.each([
        ['Du lịch Trung Quốc: Thượng Hải, Ô Trấn', '🇨🇳'],
        ['du lich trung quoc', '🇨🇳'],
        ['Trip to Japan', '🇯🇵'],
        ['Tổ chức sinh nhật', '🎂'],
        ['Birthday party', '🎂'],
        ['Đi du lịch theo tour', '✈'],
        ['Ôn thi', '📚'],
        ['Học tiếng Anh', '🇬🇧'],
        ['Dọn nhà nhanh', '🧹'],
        ['Weekend getaway', '🧳'],
        ['Nuôi mèo', '🐱'],
        // "cát" is sand, not a cat, and "đồ ăn" is not "đồ án"
        ['Xây lâu đài cát', '📁'],
        ['Chuyện linh tinh', '📁'],
    ])('gives "%s" %s', (name, emoji) => {
        expect(iconEmoji(projectIcon({ name }))).toBe(emoji);
    });

    it('keeps the icon someone picked', () => {
        expect(projectIcon({ name: 'Trip to Japan', icon: '1f994' })).toBe(
            '1f994'
        );
        expect(projectIcon({ name: 'Trip to Japan', icon: 'nope' })).toBe(
            '1f1ef-1f1f5'
        );
    });

    it('suggests several, best first', () => {
        expect(
            suggestProjectIcons('Du lịch Trung Quốc cùng gia đình').map(
                iconEmoji
            )
        ).toEqual(['🇨🇳', '✈', '👪']);
    });
});
