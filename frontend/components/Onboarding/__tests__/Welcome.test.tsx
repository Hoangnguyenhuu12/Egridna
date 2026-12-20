import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Welcome from '../Welcome';
import { clearStartHint, hasStartHint } from '../../../utils/startHint';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback ?? key,
    }),
}));

const applyStarter = jest.fn();
jest.mock('../../../utils/onboardingService', () => ({
    applyStarter: (...args: unknown[]) => applyStarter(...args),
}));

const result = {
    onboarding_starter: 'empty',
    onboarded_at: '2026-10-09T08:00:00.000Z',
    created: { areas: 0, goals: 0, projects: 0, tasks: 0, habits: 0, notes: 0 },
};

describe('Welcome', () => {
    beforeEach(() => {
        clearStartHint();
        applyStarter.mockReset();
        applyStarter.mockResolvedValue(result);
    });

    const openHabits = () =>
        fireEvent.click(screen.getByTestId('welcome-next'));

    it('starts with the habits picked, three or more', async () => {
        const onDone = jest.fn();
        render(<Welcome onDone={onDone} />);
        openHabits();
        expect(screen.getByTestId('welcome-start')).toBeDisabled();

        const pick = (name: string) =>
            fireEvent.click(screen.getByRole('button', { name }));
        pick('Drink water');
        pick('Take a walk');
        expect(screen.getByTestId('welcome-start')).toBeDisabled();
        pick('Read a few pages');
        pick('Tidy up for 5 minutes');
        pick('Go to bed on time');
        pick('Take a walk');
        expect(screen.getByTestId('welcome-start')).toBeEnabled();
        fireEvent.click(screen.getByTestId('welcome-start'));

        await waitFor(() => expect(onDone).toHaveBeenCalledWith(result));
        expect(applyStarter).toHaveBeenCalledWith({
            key: 'empty',
            habits: [
                { name: 'Drink water', period: 'daily' },
                { name: 'Read a few pages', period: 'daily' },
                { name: 'Tidy up for 5 minutes', period: 'daily' },
                { name: 'Go to bed on time', period: 'daily' },
            ],
        });
        expect(hasStartHint()).toBe(true);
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
        openHabits();
        for (const name of ['Drink water', 'Take a walk', 'Read a few pages'])
            fireEvent.click(screen.getByRole('button', { name }));
        fireEvent.click(screen.getByTestId('welcome-start'));

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Could not save'
        );
        expect(onDone).not.toHaveBeenCalled();
        expect(screen.getByTestId('welcome-start')).not.toBeDisabled();
    });
});
