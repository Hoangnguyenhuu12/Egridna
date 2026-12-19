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
            streak: { days: 12, done_today: true, shields: 1 },
        }),
}));

describe('TodayCoinStrip', () => {
    it('shows coins, the level bar and the streak', async () => {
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
        expect(screen.getByTestId('streak-badge')).toHaveTextContent(
            'Streak: 12Shields: 1'
        );
    });
});
