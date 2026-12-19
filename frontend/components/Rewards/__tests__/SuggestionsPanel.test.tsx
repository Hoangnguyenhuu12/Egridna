import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import SuggestionsPanel from '../SuggestionsPanel';
import {
    SUGGESTIONS,
    timesPerWeek,
} from '../../../constants/egridnaSuggestions';

jest.mock('react-i18next', () => {
    const t = (
        _key: string,
        fallback: string,
        values?: Record<string, unknown>
    ) =>
        String(fallback).replace(/{{(\w+)}}/g, (_m, name) =>
            String(values?.[name] ?? '')
        );
    const i18n = { language: 'vi' };
    return { useTranslation: () => ({ t, i18n }) };
});
jest.mock('../../../utils/habitUtils', () => ({ scheduleSummary: () => null }));
jest.mock('../../../store/useStore', () => ({
    useStore: (selector: any) =>
        selector({ habitsStore: { loadHabits: jest.fn() } }),
}));

const mockHabit = jest.fn();
const mockReward = jest.fn();
const mockTask = jest.fn();
jest.mock('../../../utils/habitsService', () => ({
    fetchHabits: () => Promise.resolve([{ name: 'piano ' }]),
    createHabit: (data: unknown) => mockHabit(data),
}));
jest.mock('../../../utils/rewardsService', () => ({
    fetchRewards: () => Promise.resolve([{ name: 'Trà sữa' }]),
    createReward: (data: unknown) => mockReward(data),
}));
jest.mock('../../../utils/tasksService', () => ({
    createTask: (data: unknown) => mockTask(data),
}));

describe('SuggestionsPanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockHabit.mockResolvedValue({});
        mockReward.mockResolvedValue({});
        mockTask.mockResolvedValue({});
    });

    it('adds the ticked items with edited names and coins, not existing ones', async () => {
        const onClose = jest.fn();
        render(<SuggestionsPanel onClose={onClose} onAdded={jest.fn()} />);

        expect(
            await screen.findByRole('checkbox', { name: 'Piano' })
        ).toBeDisabled();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Gym' }));
        fireEvent.click(
            screen.getByRole('checkbox', { name: 'Hoàn thành deadline' })
        );
        fireEvent.change(screen.getByLabelText('Coins: Xem phim'), {
            target: { value: '90' },
        });
        fireEvent.change(screen.getByDisplayValue('Rửa bát'), {
            target: { value: 'Rửa chén' },
        });
        fireEvent.click(screen.getByRole('button', { name: /^Add/ }));

        await waitFor(() => expect(onClose).toHaveBeenCalled());
        const habits = mockHabit.mock.calls.map(([data]) => data.name);
        expect(habits).toContain('Rửa chén');
        expect(habits).not.toContain('Gym');
        expect(habits).not.toContain('Piano');
        const rewards = mockReward.mock.calls.map(([data]) => data);
        expect(rewards).toContainEqual({
            name: 'Xem phim',
            cost: 90,
            icon: 'movie',
        });
        expect(rewards.map((r) => r.name)).not.toContain('Trà sữa');
        expect(mockTask).toHaveBeenCalledTimes(1);
        expect(mockTask).toHaveBeenCalledWith(
            expect.objectContaining({ reward_coins: 5 })
        );
    });

    it('does not accept more than 5 coins on a habit', async () => {
        render(<SuggestionsPanel onClose={jest.fn()} onAdded={jest.fn()} />);
        fireEvent.change(await screen.findByLabelText('Coins: Gym'), {
            target: { value: '6' },
        });
        expect(screen.getByRole('button', { name: /^Add/ })).toBeDisabled();
    });

    it('prices a movie at about a week of habits', () => {
        const weekly = SUGGESTIONS.filter((s) => s.habit).reduce(
            (sum, s) => sum + s.coins * timesPerWeek(s.habit!),
            0
        );
        const movie = SUGGESTIONS.find((s) => s.id === 'movie')!.coins;
        expect(weekly).toBeGreaterThanOrEqual(movie);
        expect(weekly).toBeLessThan(movie * 1.5);
        expect(
            SUGGESTIONS.filter((s) => s.group !== 'rewards').every(
                (s) => s.coins >= 1 && s.coins <= 5
            )
        ).toBe(true);
    });
});
