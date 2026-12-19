import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import DailyGoal from '../DailyGoal';
import { openDailyGift } from '../../../utils/rewardsService';

jest.mock('react-i18next', () => {
    const t = (_key: string, fallback: string, values?: any) =>
        fallback.replace(/{{(\w+)}}/g, (_m, name) => String(values?.[name]));
    return { useTranslation: () => ({ t }) };
});
const mockError = jest.fn();
jest.mock('../../Shared/ToastContext', () => ({
    useToast: () => ({ showErrorToast: mockError }),
}));
jest.mock('../../../utils/rewardsService', () => ({
    COINS_CHANGED_EVENT: 'x',
    openDailyGift: jest.fn(),
}));

const daily = (done: number, claimed = false) => ({
    done,
    goal: 3,
    gift: 5,
    claimed,
});

describe('DailyGoal', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (openDailyGift as jest.Mock).mockResolvedValue({ amount: 5 });
    });

    it('comes up when the goal is reached, opens the gift, then closes', async () => {
        const { rerender } = render(<DailyGoal daily={daily(2)} />);
        expect(screen.getByRole('progressbar')).toHaveAttribute(
            'aria-valuenow',
            '2'
        );
        expect(screen.queryByTestId('daily-gift')).toBeNull();

        rerender(<DailyGoal daily={daily(3)} />);
        expect(screen.getByRole('dialog')).toHaveTextContent('3 done!');
        fireEvent.click(screen.getByText('Open it (+5 coins)'));

        expect(await screen.findByText('+5 coins!')).toBeInTheDocument();
        rerender(<DailyGoal daily={daily(3, true)} />);
        fireEvent.click(screen.getByText('Continue'));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(openDailyGift).toHaveBeenCalledTimes(1);
    });

    it('keeps a gift left unopened for later, without popping up', () => {
        render(<DailyGoal daily={daily(4)} />);
        expect(screen.queryByRole('dialog')).toBeNull();

        fireEvent.click(screen.getByTestId('daily-gift'));
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByTestId('daily-gift')).toBeInTheDocument();
    });

    it.each([
        [0, false, 'normal'],
        [1, false, 'wink'],
        [3, false, 'excited'],
        [3, true, 'happy'],
    ])('with %i done (gift open: %s) looks %s', (done, claimed, mood) => {
        const { container } = render(
            <DailyGoal daily={daily(done, claimed)} />
        );
        expect(container.querySelector('[data-mood]')).toHaveAttribute(
            'data-mood',
            mood
        );
    });

    it('says so when the gift cannot be opened', async () => {
        (openDailyGift as jest.Mock).mockRejectedValue(new Error('no'));
        render(<DailyGoal daily={daily(3)} />);
        fireEvent.click(screen.getByTestId('daily-gift'));
        fireEvent.click(screen.getByText('Open it (+5 coins)'));

        await waitFor(() => expect(mockError).toHaveBeenCalled());
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});
