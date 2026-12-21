import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import AIChatPanel from '../AIChatPanel';
import { setChatbotRunner } from '../chatbotActions';
import {
    ChatError,
    confirmChatAction,
    fetchChatStatus,
    sendChat,
} from '../../../utils/aiChatService';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string | Record<string, string>) => {
            if (typeof fallback === 'string') return fallback;
            if (fallback && typeof fallback === 'object') {
                return (fallback.defaultValue || key).replace(
                    /\{\{(\w+)\}\}/g,
                    (_m, name) => fallback[name] ?? ''
                );
            }
            return key;
        },
    }),
}));

jest.mock('../../../utils/aiChatService', () => {
    const actual = jest.requireActual('../../../utils/aiChatService');
    return {
        ...actual,
        sendChat: jest.fn(),
        confirmChatAction: jest.fn(),
        fetchChatStatus: jest.fn(),
    };
});

jest.mock('../../../utils/rewardsService', () => ({
    notifyCoinsChanged: jest.fn(),
}));

const typeAndSend = (text: string) => {
    const box = screen.getByLabelText('Message the AI…');
    fireEvent.change(box, { target: { value: text } });
    fireEvent.keyDown(box, { key: 'Enter' });
};

describe('AIChatPanel', () => {
    beforeEach(() => {
        sessionStorage.clear();
        (sendChat as jest.Mock).mockReset();
        (confirmChatAction as jest.Mock).mockReset();
        (fetchChatStatus as jest.Mock).mockReset();
        (fetchChatStatus as jest.Mock).mockResolvedValue({
            mode: 'online',
            provider: 'Google Gemini',
        });
    });

    it('opens the page the answer asks for, after a moment', async () => {
        jest.useFakeTimers();
        const runner = {
            navigate: jest.fn(),
            openCreate: jest.fn(),
            setTheme: jest.fn(),
        };
        const remove = setChatbotRunner(runner);
        const onClose = jest.fn();
        (sendChat as jest.Mock).mockResolvedValue({
            reply: 'Mở trang Phần thưởng.',
            actions: [],
            pending: [],
            action: { name: 'navigate', params: { page: 'rewards' } },
        });
        render(<AIChatPanel onClose={onClose} />);

        fireEvent.click(screen.getByText('Open rewards'));
        expect(
            await screen.findByText('Mở trang Phần thưởng.')
        ).toBeInTheDocument();
        expect(runner.navigate).not.toHaveBeenCalled();
        jest.advanceTimersByTime(300);
        expect(runner.navigate).toHaveBeenCalledWith('/rewards');
        expect(onClose).toHaveBeenCalled();
        remove();
        jest.useRealTimers();
    });

    it('does nothing for an action that is not allowed, and says so', async () => {
        jest.useFakeTimers();
        const runner = {
            navigate: jest.fn(),
            openCreate: jest.fn(),
            setTheme: jest.fn(),
        };
        const remove = setChatbotRunner(runner);
        (sendChat as jest.Mock).mockResolvedValue({
            reply: 'Ok.',
            actions: [],
            pending: [],
            action: { name: 'navigate', params: { page: 'javascript:x' } },
        });
        render(<AIChatPanel onClose={jest.fn()} />);

        typeAndSend('mở trang lạ');
        await screen.findByText('Ok.');
        jest.advanceTimersByTime(300);
        expect(
            await screen.findByText('I can’t do that on the page.')
        ).toBeInTheDocument();
        expect(runner.navigate).not.toHaveBeenCalled();
        remove();
        jest.useRealTimers();
    });

    it('offers quick replies', () => {
        render(<AIChatPanel onClose={jest.fn()} />);
        for (const text of [
            'What can you do?',
            'How do I use this?',
            'What do I have today?',
            'Open rewards',
        ]) {
            expect(screen.getAllByText(text).length).toBeGreaterThan(0);
        }
    });

    it('shows the offline assistant and where to add a key', async () => {
        (fetchChatStatus as jest.Mock).mockResolvedValue({
            mode: 'offline',
            provider: null,
        });
        render(<AIChatPanel onClose={jest.fn()} />);

        expect(await screen.findByTestId('ai-chat-mode')).toHaveTextContent(
            'Offline'
        );
        expect(screen.getByText('Add my AI key')).toHaveAttribute(
            'href',
            expect.stringContaining('/profile?section=ai-assistant')
        );
        expect(screen.getByText('How do I earn coins?')).toBeInTheDocument();
    });

    it('says when the key stopped working and answers offline', async () => {
        render(<AIChatPanel onClose={jest.fn()} />);
        expect(await screen.findByTestId('ai-chat-mode')).toHaveTextContent(
            'Online'
        );
        (sendChat as jest.Mock).mockResolvedValue({
            reply: 'Chào bạn!',
            actions: [],
            pending: [],
            mode: 'offline',
            key_problem: 'invalid',
        });

        typeAndSend('xin chào');

        expect(
            await screen.findByText(/Your AI key does not work any more/)
        ).toBeInTheDocument();
        expect(screen.getByText('Chào bạn!')).toBeInTheDocument();
        expect(screen.getByTestId('ai-chat-mode')).toHaveTextContent('Offline');
    });

    it('sends the talk so far and shows the answer', async () => {
        (sendChat as jest.Mock).mockResolvedValue({
            reply: 'Đã thêm việc.',
            actions: [{ tool: 'create_task', ok: true }],
            pending: [],
        });
        render(<AIChatPanel onClose={jest.fn()} />);

        typeAndSend('Thêm việc giặt đồ');

        expect(await screen.findByText('Đã thêm việc.')).toBeInTheDocument();
        expect(sendChat).toHaveBeenCalledWith([
            { role: 'user', content: 'Thêm việc giặt đồ' },
        ]);
        // Something changed, so closing reloads the page data.
        expect(sessionStorage.getItem('egridna:ai-chat-changed')).toBe('1');
    });

    it('asks before deleting and deletes only on the button', async () => {
        const action = {
            tool: 'delete_task',
            args: { id: 'abc' },
            label: 'Việc cũ',
        };
        (sendChat as jest.Mock).mockResolvedValue({
            reply: 'Bấm nút để xác nhận.',
            actions: [],
            pending: [action],
        });
        (confirmChatAction as jest.Mock).mockResolvedValue({ ok: true });
        render(<AIChatPanel onClose={jest.fn()} />);

        typeAndSend('Xoá việc cũ');

        expect(
            await screen.findByText('Delete task “Việc cũ”?')
        ).toBeInTheDocument();
        expect(confirmChatAction).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await waitFor(() =>
            expect(confirmChatAction).toHaveBeenCalledWith(action)
        );
        expect(await screen.findByText('Deleted.')).toBeInTheDocument();
    });

    it('explains when the AI is not set up', async () => {
        (sendChat as jest.Mock).mockRejectedValue(
            new ChatError('not configured', 'AI_NOT_CONFIGURED')
        );
        render(<AIChatPanel onClose={jest.fn()} />);

        fireEvent.click(screen.getByText('What should I focus on today?'));

        expect(
            await screen.findByText(/The AI is not set up yet/)
        ).toBeInTheDocument();
    });

    it('keeps the talk when reopened and starts over on request', async () => {
        (sendChat as jest.Mock).mockResolvedValue({
            reply: 'Chào bạn!',
            actions: [],
            pending: [],
        });
        const first = render(<AIChatPanel onClose={jest.fn()} />);
        typeAndSend('Xin chào');
        await screen.findByText('Chào bạn!');
        first.unmount();

        render(<AIChatPanel onClose={jest.fn()} />);
        expect(screen.getByText('Chào bạn!')).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('New chat'));
        expect(screen.queryByText('Chào bạn!')).toBeNull();
        expect(screen.getByText('Try one of these:')).toBeInTheDocument();
    });
});
