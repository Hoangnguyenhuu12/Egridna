import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Welcome from '../Welcome';
import { clearStartHint, hasStartHint } from '../../../utils/startHint';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback ?? key,
        i18n: { language: 'en' },
    }),
}));

const applyStarter = jest.fn();
jest.mock('../../../utils/onboardingService', () => ({
    applyStarter: (...args: unknown[]) => applyStarter(...args),
}));

const result = {
    onboarding_starter: 'empty',
    onboarded_at: '2026-10-09T08:00:00.000Z',
    created: {
        areas: 0,
        goals: 0,
        projects: 0,
        tasks: 0,
        habits: 0,
        notes: 0,
        rewards: 0,
    },
};

describe('Welcome', () => {
    beforeEach(() => {
        clearStartHint();
        applyStarter.mockReset();
        applyStarter.mockResolvedValue(result);
    });

    const tap = (name: string | RegExp) =>
        fireEvent.click(screen.getByRole('button', { name }));
    const next = () => fireEvent.click(screen.getByTestId('welcome-next'));

    // Three questions, one tap more than the least possible.
    const answer = () => {
        next();
        expect(screen.getByTestId('welcome-next')).toBeDisabled();
        tap('Studying');
        tap('A tidy home');
        next();
        tap('Morning');
        tap('Food and milk tea');
        next();
    };

    it('turns the answers into picked habits, tasks and rewards', async () => {
        const onDone = jest.fn();
        render(<Welcome onDone={onDone} />);
        answer();
        fireEvent.click(screen.getByTestId('welcome-start'));

        await waitFor(() => expect(onDone).toHaveBeenCalledWith(result));
        expect(applyStarter).toHaveBeenCalledWith({
            key: 'empty',
            habits: [
                {
                    name: 'Study for 15 minutes',
                    period: 'daily',
                    times: 1,
                    time_of_day: 'morning',
                    coins: 2,
                },
                {
                    name: 'Tidy up for 5 minutes',
                    period: 'daily',
                    times: 1,
                    time_of_day: 'morning',
                    coins: 1,
                },
                {
                    name: 'Do homework',
                    period: 'weekly',
                    times: 3,
                    time_of_day: 'morning',
                    coins: 3,
                },
            ],
            tasks: [
                { name: 'Write down your next deadlines', due: 'today' },
                { name: 'Clear out one drawer', due: 'today' },
            ],
            rewards: [
                { name: 'Lie down for 20 minutes', cost: 5, icon: 'sleep' },
                { name: 'A snack', cost: 10, icon: 'snack' },
                { name: 'Milk tea', cost: 20, icon: 'drink' },
                { name: 'Eat out', cost: 40, icon: 'food' },
            ],
        });
        expect(hasStartHint()).toBe(true);
    });

    it('needs three habits, and leaves out what was tapped off', async () => {
        render(<Welcome onDone={jest.fn()} />);
        answer();
        tap(/Do homework/);
        expect(screen.getByTestId('welcome-start')).toBeDisabled();
        tap(/Make the bed/);
        tap(/Wash the dishes/);
        tap('Clear out one drawer');
        tap(/Eat out/);
        fireEvent.click(screen.getByTestId('welcome-start'));

        await waitFor(() => expect(applyStarter).toHaveBeenCalled());
        const sent = applyStarter.mock.calls[0][0];
        expect(sent.habits).toHaveLength(4);
        expect(sent.tasks).toHaveLength(1);
        expect(sent.rewards).toHaveLength(3);
    });

    it('goes back with the answers kept', () => {
        render(<Welcome onDone={jest.fn()} />);
        next();
        tap('Reading');
        next();
        fireEvent.click(screen.getByTestId('welcome-back'));
        expect(screen.getByRole('button', { name: 'Reading' })).toHaveAttribute(
            'aria-pressed',
            'true'
        );
    });

    it('records the visit when skipped', async () => {
        const onDone = jest.fn();
        render(<Welcome onDone={onDone} />);
        fireEvent.click(screen.getByTestId('welcome-skip'));

        await waitFor(() => expect(onDone).toHaveBeenCalledWith(result));
        expect(applyStarter).toHaveBeenCalledWith({ key: 'empty' });
    });

    it('saves nothing when a replay is skipped', () => {
        const onDone = jest.fn();
        render(<Welcome replay onDone={onDone} />);
        fireEvent.click(screen.getByTestId('welcome-skip'));

        expect(onDone).toHaveBeenCalledWith(null);
        expect(applyStarter).not.toHaveBeenCalled();
    });

    it('keeps the page and shows the error when it fails', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        applyStarter.mockRejectedValue(new Error('Network down'));
        const onDone = jest.fn();
        render(<Welcome onDone={onDone} />);
        answer();
        fireEvent.click(screen.getByTestId('welcome-start'));

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Could not save'
        );
        expect(onDone).not.toHaveBeenCalled();
        expect(screen.getByTestId('welcome-start')).not.toBeDisabled();
    });
});
