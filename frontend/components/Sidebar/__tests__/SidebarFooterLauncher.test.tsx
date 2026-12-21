import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SidebarFooter from '../SidebarFooter';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/today', search: '' }),
}));

jest.mock('../../Shared/ToastContext', () => ({
    useToast: () => ({
        showSuccessToast: jest.fn(),
        showErrorToast: jest.fn(),
    }),
}));

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: any) =>
            typeof fallback === 'string' ? fallback : key,
    }),
}));

jest.mock('../../../contexts/TelegramStatusContext', () => ({
    useTelegramStatus: () => ({ status: 'none' }),
}));

const noop = jest.fn();

const renderFooter = async (
    setIsSidebarOpen = jest.fn(),
    user: { email: string; is_guest?: boolean } = { email: 'test@example.com' }
) => {
    render(
        <SidebarFooter
            currentUser={user}
            isDarkMode={false}
            toggleDarkMode={noop}
            isSidebarOpen
            setIsSidebarOpen={setIsSidebarOpen}
            isDropdownOpen={false}
            toggleDropdown={noop}
            openTaskModal={noop}
            openProjectModal={noop}
            onCreateNote={noop}
            openAreaModal={noop}
            openTagModal={noop}
        />
    );
    // Egridna: the version is no longer shown; wait for its fetch instead.
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    return { setIsSidebarOpen };
};

describe('SidebarFooter AI chat button', () => {
    beforeEach(() => {
        (global as any).fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ version: 'v1' }),
        });
    });

    // Egridna: it replaced the "+" create menu
    it('opens the AI chat window and closes it again', async () => {
        await renderFooter();
        expect(screen.queryByTestId('ai-chat-panel')).toBeNull();

        fireEvent.click(screen.getByTestId('ai-chat-button'));
        expect(screen.getByTestId('ai-chat-panel')).toBeInTheDocument();
        expect(screen.getByText('Try one of these:')).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Close'));
        expect(screen.queryByTestId('ai-chat-panel')).toBeNull();
    });
});

describe('SidebarFooter all-entities launcher', () => {
    beforeEach(() => {
        mockNavigate.mockClear();
        (global as any).fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ version: 'v1' }),
        });
    });

    it('sits to the right of the AI chat button and opens the modal', async () => {
        await renderFooter();
        const create = screen.getByTestId('ai-chat-button');
        const launcher = screen.getByTestId('app-launcher-button');

        expect(
            create.compareDocumentPosition(launcher) &
                Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
        expect(screen.queryByRole('dialog')).toBeNull();

        fireEvent.click(launcher);

        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('navigates with the title and closes the modal on selection', async () => {
        await renderFooter();
        fireEvent.click(screen.getByTestId('app-launcher-button'));

        fireEvent.click(screen.getByTestId('app-launcher-notes'));

        expect(mockNavigate).toHaveBeenCalledWith('/notes', {
            state: { title: 'Notes' },
        });
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('collapses the sidebar on narrow screens after selection', async () => {
        const original = window.innerWidth;
        Object.defineProperty(window, 'innerWidth', {
            value: 500,
            configurable: true,
        });
        const { setIsSidebarOpen } = await renderFooter();

        fireEvent.click(screen.getByTestId('app-launcher-button'));
        fireEvent.click(screen.getByTestId('app-launcher-tags'));

        expect(setIsSidebarOpen).toHaveBeenCalledWith(false);
        Object.defineProperty(window, 'innerWidth', {
            value: original,
            configurable: true,
        });
    });
});

describe('SidebarFooter feedback button', () => {
    beforeEach(() => {
        (global as any).fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ version: 'v1' }),
        });
    });

    it('opens the feedback modal', async () => {
        await renderFooter();
        expect(screen.queryByTestId('feedback-modal')).toBeNull();

        fireEvent.click(screen.getByTestId('feedback-button'));

        expect(screen.getByTestId('feedback-modal')).toBeInTheDocument();
    });

    // Egridna: feedback is for signed-up people, guests do not get it.
    it('is not shown to a guest', async () => {
        await renderFooter(jest.fn(), {
            email: 'guest-1@guest.egridna.invalid',
            is_guest: true,
        });
        expect(screen.queryByTestId('feedback-button')).toBeNull();
    });
});
