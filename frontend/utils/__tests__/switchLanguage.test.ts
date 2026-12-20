import { switchLanguage } from '../switchLanguage';
import { updateProfile } from '../profileService';
import { onLanguage, renameReadyMade } from '../readyMadeNames';
import { useStore } from '../../store/useStore';

jest.mock('../profileService', () => ({ updateProfile: jest.fn() }));

const i18nAt = (language: string, log: string[]) => {
    const i18n = {
        language,
        loadLanguages: jest.fn(async () => {
            log.push('loaded');
        }),
        changeLanguage: jest.fn(async (next: string) => {
            log.push('shown');
            i18n.language = next;
        }),
    };
    return i18n;
};

describe('switchLanguage', () => {
    it('loads and saves first, then changes everything once', async () => {
        const log: string[] = [];
        (updateProfile as jest.Mock).mockImplementation(async () => {
            log.push('saved');
        });
        useStore.getState().habitsStore.setHabits([
            { uid: 'a', name: 'Make the bed' },
            { uid: 'b', name: 'My own habit' },
        ] as never);
        const heard = jest.fn();
        const stop = onLanguage(heard);
        const i18n = i18nAt('en', log);

        await switchLanguage(i18n as never, 'vi');
        stop();

        expect(log.slice(0, 2).sort()).toEqual(['loaded', 'saved']);
        expect(log[2]).toBe('shown');
        expect(i18n.changeLanguage).toHaveBeenCalledTimes(1);
        expect(heard).toHaveBeenCalledWith('vi');
        expect(
            useStore.getState().habitsStore.habits.map(({ name }) => name)
        ).toEqual(['Dọn giường', 'My own habit']);
    });

    it('still changes the page when the choice cannot be saved', async () => {
        const error = jest.spyOn(console, 'error').mockImplementation();
        (updateProfile as jest.Mock).mockRejectedValue(new Error('offline'));
        const i18n = i18nAt('vi', []);
        await switchLanguage(i18n as never, 'en');
        expect(i18n.language).toBe('en');
        error.mockRestore();
    });
});

describe('renameReadyMade', () => {
    it('renames inside groups and keeps what did not change', () => {
        const data = {
            groups: { today: [{ name: 'Dọn giường' }] },
            mine: [{ name: 'Việc của tôi' }],
        };
        const renamed = renameReadyMade(data, 'en');
        expect(renamed.groups.today[0].name).toBe('Make the bed');
        expect(renamed.mine).toBe(data.mine);
        expect(renameReadyMade(data, 'vi')).toBe(data);
    });
});
