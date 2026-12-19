import React from 'react';
import { render, screen } from '@testing-library/react';
import TodayCoinStrip from '../TodayCoinStrip';

jest.mock('react-i18next', () => {
    const t = (
        _key: string,
        fallback: string | Record<string, unknown>,
        values?: Record<string, unknown>
    ) => {
        const options = typeof fallback === 'object' ? fallback : values;
        const text =
            typeof fallback === 'string'
                ? fallback
                : String(fallback?.defaultValue ?? _key);
        return text.replace(/{{(\w+)}}/g, (_m, name) =>
            String(options?.[name] ?? '')
        );
    };
    return { useTranslation: () => ({ t, i18n: { language: 'en' } }) };
});

jest.mock('react-router-dom', () => ({
    Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
        <a href={to}>{children}</a>
    ),
}));

const mockLoadHabits = jest.fn();
jest.mock('../../../store/useStore', () => ({
    useStore: (selector: any) =>
        selector({
            userSettingsStore: { habitsEnabled: true },
            habitsStore: {
                loadHabits: mockLoadHabits,
                habits: [
                    { uid: 'a', name: 'Piano', habit_current_streak: 4 },
                    { uid: 'b', name: 'Bơi', habit_current_streak: 12 },
                    { uid: 'c', name: 'Đọc', habit_current_streak: 0 },
                    {
                        uid: 'd',
                        name: 'Bỏ đường',
                        habit_polarity: 'quit',
                        habit_current_streak: 30,
                    },
                ],
            },
        }),
}));

jest.mock('../../../utils/rewardsService', () => ({
    COINS_CHANGED_EVENT: 'egridna:coins-changed',
    fetchWallet: () =>
        Promise.resolve({
            balance: 120,
            today: { earned: 35, spent: 0 },
            defaults: { low: 5, medium: 10, high: 20 },
            lifetime_earned: 150,
            level: { level: 2, current: 50, needed: 200 },
            target: { name: 'Xem phim', icon: 'movie', cost: 300 },
        }),
}));

describe('TodayCoinStrip', () => {
    it('shows coins, the level bar and the longest build streaks', async () => {
        render(<TodayCoinStrip />);

        expect(await screen.findByText('120')).toBeInTheDocument();
        expect(screen.getByText('+35 today')).toBeInTheDocument();
        expect(screen.getByText('Level 2')).toBeInTheDocument();
        expect(screen.getByRole('progressbar')).toHaveAttribute(
            'aria-valuenow',
            '25'
        );
        expect(screen.getByText(/Xem phim/)).toHaveTextContent(
            'Xem phim · 180 coins to go'
        );
        const streaks = screen
            .getAllByRole('listitem')
            .map((item) => item.textContent);
        expect(streaks).toEqual([' 12 · Bơi', ' 4 · Piano']);
        expect(mockLoadHabits).toHaveBeenCalled();
    });
});
