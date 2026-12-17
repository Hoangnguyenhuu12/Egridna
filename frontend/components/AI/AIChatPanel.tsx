import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    SparklesIcon,
    XMarkIcon,
    PaperAirplaneIcon,
} from '@heroicons/react/24/outline';

interface AIChatPanelProps {
    onClose: () => void;
}

// Egridna: the chat with an AI that will add and change tasks, projects and
// notes for you. Only the window exists for now; the box is turned off until
// the assistant behind it is built.
const AIChatPanel: React.FC<AIChatPanelProps> = ({ onClose }) => {
    const { t } = useTranslation();

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    const examples = [
        t('aiChat.example1', 'Add “practise piano 30 minutes” every evening'),
        t('aiChat.example2', 'Move my overdue gym tasks to tomorrow'),
        t('aiChat.example3', 'What should I focus on today?'),
    ];

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:px-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="ai-chat-title"
                className="flex w-full max-w-lg flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-gray-800 shadow-xl max-h-[85vh]"
                onClick={(e) => e.stopPropagation()}
                data-testid="ai-chat-panel"
            >
                <div className="flex items-start justify-between border-b border-gray-100 dark:border-white/10 px-5 py-4">
                    <div className="flex items-center">
                        <span className="mr-3 flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-500/10">
                            <SparklesIcon className="h-5 w-5 text-violet-500" />
                        </span>
                        <div>
                            <h2
                                id="ai-chat-title"
                                className="text-lg font-semibold text-gray-900 dark:text-white"
                            >
                                {t('aiChat.title', 'Chat with AI')}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'aiChat.subtitle',
                                    'Ask it to add, move or tidy your tasks for you.'
                                )}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-200"
                        aria-label={t('common.close', 'Close')}
                    >
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-6">
                    <div className="rounded-xl bg-violet-50 dark:bg-violet-500/10 px-4 py-3 text-sm text-violet-900 dark:text-violet-100">
                        <p className="font-medium">
                            {t('aiChat.comingSoon', 'Coming soon')}
                        </p>
                        <p className="mt-1 text-violet-800/80 dark:text-violet-100/80">
                            {t(
                                'aiChat.comingSoonHint',
                                'The AI chat is not ready yet. Once it is, you will be able to ask things like:'
                            )}
                        </p>
                    </div>
                    <ul className="mt-4 space-y-2">
                        {examples.map((example) => (
                            <li
                                key={example}
                                className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm text-gray-500 dark:text-gray-400"
                            >
                                {example}
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex items-center gap-2 border-t border-gray-100 dark:border-white/10 px-5 py-4">
                    <input
                        type="text"
                        disabled
                        placeholder={t('aiChat.placeholder', 'Message the AI…')}
                        aria-label={t('aiChat.placeholder', 'Message the AI…')}
                        className="flex-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 disabled:cursor-not-allowed"
                    />
                    <button
                        type="button"
                        disabled
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label={t('aiChat.send', 'Send')}
                    >
                        <PaperAirplaneIcon className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AIChatPanel;
