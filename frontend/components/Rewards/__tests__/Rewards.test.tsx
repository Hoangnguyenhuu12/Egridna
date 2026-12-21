import React from 'react';
import {
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import Rewards from '../Rewards';

jest.mock('react-i18next', () => {
    const t = (
        _key: string,
        fallback: string,
        values?: Record<string, unknown>
    ) =>
        fallback.replace(/{{(\w+)}}/g, (_m, name) =>
            String(values?.[name] ?? '')
        );
    const i18n = { language: 'en' };
    return { useTranslation: () => ({ t, i18n }) };
});

jest.mock('../SuggestionsPanel', () => () => null);

const mockBuyShield = jest.fn();
const mockStreak = {
    shields: 1,
    shield_max: 2,
    shield_cost: 10,
    shield_every: 7,
};
jest.mock('../../Shared/ToastContext', () => ({
    useToast: () => ({ showErrorToast: jest.fn() }),
}));
const mockRedeem = jest.fn();
const mockRefund = jest.fn();
const mockUpdate = jest.fn();
const mockUndoEntry = jest.fn();
jest.mock('../../../utils/rewardsService', () => ({
    COINS_CHANGED_EVENT: 'egridna:coins-changed',
    fetchWallet: () =>
        Promise.resolve({
            balance: 120,
            today: { earned: 0, spent: 0 },
            defaults: {},
            streak: { ...mockStreak },
        }),
    fetchRewards: () =>
        Promise.resolve([
            { uid: 'tea', name: 'Tea', cost: 100, is_target: false },
            { uid: 'film', name: 'Film', cost: 300, is_target: true },
        ]),
    fetchCoinHistory: () =>
        Promise.resolve([
            {
                uid: 'p1',
                amount: 50,
                kind: 'project_done',
                label: 'Canon',
                refundable: false,
                created_at: '2026-12-19T10:00:00Z',
            },
            {
                uid: 'd1',
                amount: 3,
                kind: 'task_done',
                label: 'Wipe the desk',
                refundable: false,
                undoable: true,
                created_at: '2026-12-21T09:00:00Z',
            },
        ]),
    undoHistoryEntry: (uid: string) => mockUndoEntry(uid),
    buyShield: () => mockBuyShield(),
    redeemReward: (uid: string) => mockRedeem(uid),
    refundPurchase: (uid: string) => mockRefund(uid),
    updateReward: (...args: unknown[]) => mockUpdate(...args),
    createReward: jest.fn(),
    deleteReward: jest.fn(),
}));

describe('Rewards', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockRedeem.mockResolvedValue({ transaction_uid: 'tx1' });
        mockRefund.mockResolvedValue(undefined);
        mockUpdate.mockResolvedValue({});
        mockUndoEntry.mockResolvedValue(undefined);
    });

    it('removes a task finished by mistake from the history', async () => {
        render(<Rewards />);
        await screen.findByText('Wipe the desk');
        // Only entries that can be taken back get the button.
        expect(screen.queryByTestId('history-undo-p1')).toBeNull();
        fireEvent.click(screen.getByTestId('history-undo-d1'));
        await waitFor(() => expect(mockUndoEntry).toHaveBeenCalledWith('d1'));
        await waitFor(() =>
            expect(screen.queryByText('Wipe the desk')).not.toBeInTheDocument()
        );
    });

    it('offers to undo a purchase right after it', async () => {
        render(<Rewards />);
        await screen.findByText('Tea');
        fireEvent.click(screen.getAllByText('Buy')[0]);
        fireEvent.click(await screen.findByText('Undo'));
        await waitFor(() => expect(mockRefund).toHaveBeenCalledWith('tx1'));
        await waitFor(() =>
            expect(screen.queryByText('Undo')).not.toBeInTheDocument()
        );
    });

    it('keeps real rewards and the shield on shelves of their own', async () => {
        render(<Rewards />);
        await screen.findByText('Tea');
        const real = screen.getByRole('region', { name: 'Your rewards' });
        const streak = screen.getByRole('region', { name: 'Keep your streak' });
        expect(within(real).getByText('Film')).toBeInTheDocument();
        expect(within(real).queryByTestId('shield-card')).toBeNull();
        expect(within(streak).getByTestId('shield-card')).toBeInTheDocument();
    });

    it('sells a shield until there are enough', async () => {
        const { unmount } = render(<Rewards />);
        const buy = await screen.findByRole('button', { name: 'Buy a shield' });
        fireEvent.click(buy);
        await waitFor(() => expect(mockBuyShield).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(buy).toBeEnabled());
        unmount();

        mockStreak.shields = 2;
        render(<Rewards />);
        expect(
            await screen.findByRole('button', { name: 'Buy a shield' })
        ).toBeDisabled();
        mockStreak.shields = 1;
    });

    it('shows what is missing, the target and why coins came in', async () => {
        render(<Rewards />);
        expect(
            await screen.findByText(/You need 180 more coins/)
        ).toBeInTheDocument();
        expect(screen.getByText('project_done')).toBeInTheDocument();
        expect(screen.getByLabelText('Saving up for it')).toBeInTheDocument();
        // The other reward's "..." menu holds the target, edit and delete.
        const menus = screen.getAllByRole('button', { name: /^Options for/ });
        for (const menu of menus) {
            fireEvent.click(menu);
            if (screen.queryByRole('button', { name: 'Save up for this' }))
                break;
            fireEvent.click(menu);
        }
        fireEvent.click(
            screen.getByRole('button', { name: 'Save up for this' })
        );
        await waitFor(() =>
            expect(mockUpdate).toHaveBeenCalledWith('tea', { is_target: true })
        );
    });
});
