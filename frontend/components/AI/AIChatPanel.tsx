import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    SparklesIcon,
    XMarkIcon,
    PaperAirplaneIcon,
    TrashIcon,
    ArrowPathIcon,
} from '@heroicons/react/24/outline';
import {
    ChatError,
    ChatMessage,
    ChatMode,
    PendingAction,
    confirmChatAction,
    fetchChatStatus,
    sendChat,
} from '../../utils/aiChatService';
import { getBasePath } from '../../config/paths';
import { ChatbotAction, runChatbotAction } from './chatbotActions';

// Time to read the answer before the page changes.
const ACTION_DELAY_MS = 300;
import { notifyCoinsChanged } from '../../utils/rewardsService';

interface AIChatPanelProps {
    onClose: () => void;
}

type ConfirmState = 'open' | 'busy' | 'done' | 'kept' | 'failed';

type Entry =
    | (ChatMessage & { kind: 'message'; error?: boolean })
    | { kind: 'confirm'; action: PendingAction; state: ConfirmState };

// Kept for the browser tab, so closing and reopening the panel keeps the talk.
const STORAGE_KEY = 'egridna:ai-chat';
// Set when the AI changed something, so the page reloads its data on close.
const CHANGED_KEY = 'egridna:ai-chat-changed';

const loadEntries = (): Entry[] => {
    try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
};

// Egridna: the chat with an AI that adds and changes tasks, projects, notes
// and habits for you. Deleting waits for a tap on the button it shows.
const AIChatPanel: React.FC<AIChatPanelProps> = ({ onClose }) => {
    const { t } = useTranslation();
    const [entries, setEntries] = useState<Entry[]>(loadEntries);
    const [draft, setDraft] = useState('');
    const [busy, setBusy] = useState(false);
    // Egridna: online with the person's own key, or the offline assistant.
    const [mode, setMode] = useState<ChatMode | null>(null);
    const [provider, setProvider] = useState<string | null>(null);
    const endRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        endRef.current?.scrollIntoView?.({ block: 'end' });
    }, [entries]);

    useEffect(() => {
        let alive = true;
        fetchChatStatus()
            .then((status) => {
                if (!alive) return;
                setMode(status.mode);
                setProvider(status.provider);
            })
            .catch(() => undefined);
        return () => {
            alive = false;
        };
    }, []);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    const close = () => {
        if (sessionStorage.getItem(CHANGED_KEY)) {
            sessionStorage.removeItem(CHANGED_KEY);
            // The pages keep their own copies of tasks and projects; a reload
            // is the one way to show what the AI changed everywhere.
            window.location.reload();
            return;
        }
        onClose();
    };

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const markChanged = () => {
        sessionStorage.setItem(CHANGED_KEY, '1');
        notifyCoinsChanged();
    };

    const errorText = (error: unknown) => {
        if (error instanceof ChatError && error.code === 'AI_NOT_CONFIGURED') {
            return t(
                'aiChat.notConfigured',
                'The AI is not set up yet. The site owner needs to add an AI key first.'
            );
        }
        if (error instanceof ChatError && error.code === 'PLAN_LIMIT_REACHED') {
            return t(
                'aiChat.limitReached',
                'You have used this month’s AI messages.'
            );
        }
        return t(
            'aiChat.error',
            'The AI could not answer just now. Try again in a moment.'
        );
    };

    const send = async (text: string) => {
        const content = text.trim();
        if (!content || busy) return;
        const next: Entry[] = [
            ...entries,
            { kind: 'message', role: 'user', content },
        ];
        setEntries(next);
        setDraft('');
        setBusy(true);
        try {
            const history = next
                .filter(
                    (e): e is Extract<Entry, { kind: 'message' }> =>
                        e.kind === 'message' && !e.error
                )
                .map(({ role, content: c }) => ({ role, content: c }));
            const result = await sendChat(history);
            if (result.actions.some((a) => a.ok)) markChanged();
            if (result.mode) setMode(result.mode);
            const added: Entry[] = [];
            if (result.key_problem) {
                added.push({
                    kind: 'message',
                    role: 'assistant',
                    error: true,
                    content:
                        result.key_problem === 'quota'
                            ? t(
                                  'aiChat.keyQuota',
                                  'Your AI key has no requests left on its plan right now, so the offline assistant answers for now. Try again later.'
                              )
                            : t(
                                  'aiChat.keyInvalid',
                                  'Your AI key does not work any more (wrong or expired). Paste a new one in Settings → Connections → AI. For now the offline assistant answers.'
                              ),
                });
            }
            const reply =
                result.reply ||
                (result.incomplete
                    ? t(
                          'aiChat.incomplete',
                          'That took too many steps. Try asking for one thing at a time.'
                      )
                    : t('aiChat.done', 'Done.'));
            added.push({ kind: 'message', role: 'assistant', content: reply });
            for (const action of result.pending) {
                added.push({ kind: 'confirm', action, state: 'open' });
            }
            setEntries((current) => [...current, ...added]);
            if (result.action?.name) {
                const action = result.action;
                window.setTimeout(() => doAction(action), ACTION_DELAY_MS);
            }
        } catch (error) {
            setEntries((current) => [
                ...current,
                {
                    kind: 'message',
                    role: 'assistant',
                    content: errorText(error),
                    error: true,
                },
            ]);
        } finally {
            setBusy(false);
            inputRef.current?.focus();
        }
    };

    const setConfirm = (index: number, state: ConfirmState) =>
        setEntries((current) =>
            current.map((e, i) =>
                i === index && e.kind === 'confirm' ? { ...e, state } : e
            )
        );

    const confirm = async (index: number, action: PendingAction) => {
        setConfirm(index, 'busy');
        try {
            await confirmChatAction(action);
            markChanged();
            setConfirm(index, 'done');
        } catch {
            setConfirm(index, 'failed');
        }
    };

    // Egridna: the one thing the answer asked to do on the page.
    const doAction = (action: ChatbotAction) => {
        const outcome = runChatbotAction(action);
        if (outcome === 'done') {
            // Opening a page or a form needs the chat out of the way; dark
            // mode shows behind it.
            if (action.name !== 'set_theme') onClose();
            return;
        }
        setEntries((current) => [
            ...current,
            {
                kind: 'message',
                role: 'assistant',
                error: true,
                content:
                    outcome === 'not_allowed'
                        ? t(
                              'aiChat.actionNotAllowed',
                              'I can’t do that on the page.'
                          )
                        : t(
                              'aiChat.actionUnavailable',
                              'That can’t be done from here. Open the page from the menu and try again.'
                          ),
            },
        ]);
    };

    const quickReplies = [
        t('aiChat.quickWhatCanYouDo', 'What can you do?'),
        t('aiChat.quickGuide', 'How do I use this?'),
        t('aiChat.quickToday', 'What do I have today?'),
        t('aiChat.quickRewards', 'Open rewards'),
    ];

    const startOver = () => {
        setEntries([]);
        inputRef.current?.focus();
    };

    const examples =
        mode === 'offline'
            ? [
                  t('aiChat.offlineExample1', 'What do I have today?'),
                  t('aiChat.offlineExample2', 'Add task buy milk'),
                  t('aiChat.offlineExample3', 'How do I earn coins?'),
              ]
            : [
                  t(
                      'aiChat.example1',
                      'Add “practise piano 30 minutes” every evening'
                  ),
                  t('aiChat.example2', 'Move my overdue gym tasks to tomorrow'),
                  t('aiChat.example3', 'What should I focus on today?'),
              ];
    const settingsLink = `${getBasePath()}/profile?section=ai-assistant`;

    const deleteTitle = (action: PendingAction) => {
        const kind = t(
            `aiChat.kind.${action.tool.replace('delete_', '')}`,
            action.tool.replace('delete_', '').replace('_', ' ')
        );
        return action.label
            ? t('aiChat.deleteNamed', {
                  defaultValue: 'Delete {{kind}} “{{name}}”?',
                  kind,
                  name: action.label,
              })
            : t('aiChat.deleteUnnamed', {
                  defaultValue: 'Delete this {{kind}}?',
                  kind,
              });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:px-4"
            onClick={close}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="ai-chat-title"
                className="flex w-full max-w-lg flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-gray-800 shadow-xl h-[85vh] sm:h-[70vh]"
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
                                {mode && (
                                    <span
                                        data-testid="ai-chat-mode"
                                        className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 align-middle text-xs font-semibold ${
                                            mode === 'online'
                                                ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300'
                                                : 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300'
                                        }`}
                                        title={provider || undefined}
                                    >
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                mode === 'online'
                                                    ? 'bg-green-500'
                                                    : 'bg-gray-400'
                                            }`}
                                        />
                                        {mode === 'online'
                                            ? t('aiChat.online', 'Online')
                                            : t('aiChat.offline', 'Offline')}
                                    </span>
                                )}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'aiChat.subtitle',
                                    'Ask it to add, move or tidy your tasks for you.'
                                )}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        {entries.length > 0 && (
                            <button
                                type="button"
                                data-flat
                                onClick={startOver}
                                disabled={busy}
                                className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-40 dark:hover:bg-white/5 dark:hover:text-gray-200"
                                aria-label={t('aiChat.newChat', 'New chat')}
                                title={t('aiChat.newChat', 'New chat')}
                            >
                                <ArrowPathIcon className="h-5 w-5" />
                            </button>
                        )}
                        <button
                            type="button"
                            data-flat
                            onClick={close}
                            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-200"
                            aria-label={t('common.close', 'Close')}
                        >
                            <XMarkIcon className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                <div
                    className="flex-1 space-y-3 overflow-y-auto px-5 py-5"
                    aria-live="polite"
                >
                    {mode === 'offline' && entries.length === 0 && (
                        <div
                            className="rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3.5 py-3 text-sm text-amber-900 dark:text-amber-100"
                            data-testid="ai-chat-offline-note"
                        >
                            <p>
                                {t(
                                    'aiChat.offlineNote',
                                    'This is the offline assistant: it answers common questions and simple commands. Paste your own AI key to turn on the full AI.'
                                )}
                            </p>
                            <a
                                href={settingsLink}
                                className="mt-2 inline-block font-semibold underline underline-offset-2"
                            >
                                {t('aiChat.addKey', 'Add my AI key')}
                            </a>
                        </div>
                    )}
                    {entries.length === 0 && (
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t('aiChat.tryOne', 'Try one of these:')}
                            </p>
                            <ul className="mt-3 space-y-2">
                                {examples.map((example) => (
                                    <li key={example}>
                                        <button
                                            type="button"
                                            data-flat
                                            onClick={() => send(example)}
                                            className="w-full rounded-xl border-2 border-gray-200 dark:border-gray-700 px-3 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:border-violet-300 hover:bg-violet-50 dark:hover:border-violet-500/50 dark:hover:bg-violet-500/10"
                                        >
                                            {example}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {entries.map((entry, index) =>
                        entry.kind === 'message' ? (
                            <div
                                key={index}
                                className={`flex ${
                                    entry.role === 'user'
                                        ? 'justify-end'
                                        : 'justify-start'
                                }`}
                            >
                                <p
                                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${
                                        entry.role === 'user'
                                            ? 'rounded-br-md bg-green-600 text-white'
                                            : entry.error
                                              ? 'rounded-bl-md bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-200'
                                              : 'rounded-bl-md bg-gray-100 text-gray-900 dark:bg-gray-700/60 dark:text-gray-100'
                                    }`}
                                >
                                    {entry.content}
                                </p>
                            </div>
                        ) : (
                            <div
                                key={index}
                                className="rounded-2xl border-2 border-red-200 dark:border-red-500/30 bg-red-50/60 dark:bg-red-500/10 px-4 py-3"
                                data-testid="ai-chat-confirm"
                            >
                                <p className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-white">
                                    <TrashIcon className="h-4 w-4 text-red-500" />
                                    {deleteTitle(entry.action)}
                                </p>
                                {entry.state === 'open' ||
                                entry.state === 'busy' ? (
                                    <div className="mt-3 flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                confirm(index, entry.action)
                                            }
                                            disabled={entry.state === 'busy'}
                                            className="rounded-xl bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                        >
                                            {t(
                                                'aiChat.confirmDelete',
                                                'Delete'
                                            )}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setConfirm(index, 'kept')
                                            }
                                            disabled={entry.state === 'busy'}
                                            className="rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-100 disabled:opacity-50"
                                        >
                                            {t('aiChat.keep', 'Keep it')}
                                        </button>
                                    </div>
                                ) : (
                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                                        {entry.state === 'done'
                                            ? t('aiChat.deleted', 'Deleted.')
                                            : entry.state === 'kept'
                                              ? t(
                                                    'aiChat.kept',
                                                    'Kept, nothing deleted.'
                                                )
                                              : t(
                                                    'aiChat.deleteFailed',
                                                    'Could not delete it.'
                                                )}
                                    </p>
                                )}
                            </div>
                        )
                    )}

                    {busy && (
                        <div className="flex justify-start" role="status">
                            <span className="flex gap-1 rounded-2xl rounded-bl-md bg-gray-100 px-3.5 py-3 dark:bg-gray-700/60">
                                <span className="sr-only">
                                    {t('aiChat.thinking', 'Thinking…')}
                                </span>
                                {[0, 150, 300].map((delay) => (
                                    <span
                                        key={delay}
                                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400"
                                        style={{ animationDelay: `${delay}ms` }}
                                    />
                                ))}
                            </span>
                        </div>
                    )}
                    <div ref={endRef} />
                </div>

                <div
                    className="flex gap-2 overflow-x-auto border-t border-gray-100 dark:border-white/10 px-5 pt-3"
                    data-testid="ai-chat-quick-replies"
                >
                    {quickReplies.map((text) => (
                        <button
                            key={text}
                            type="button"
                            data-flat
                            disabled={busy}
                            onClick={() => send(text)}
                            className="shrink-0 rounded-full border-2 border-gray-200 dark:border-gray-700 px-3 py-1 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:border-violet-300 hover:bg-violet-50 disabled:opacity-40 dark:hover:border-violet-500/50 dark:hover:bg-violet-500/10"
                        >
                            {text}
                        </button>
                    ))}
                </div>
                <form
                    className="flex items-end gap-2 px-5 py-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        send(draft);
                    }}
                >
                    <textarea
                        ref={inputRef}
                        rows={1}
                        value={draft}
                        maxLength={4000}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                send(draft);
                            }
                        }}
                        placeholder={t('aiChat.placeholder', 'Message the AI…')}
                        aria-label={t('aiChat.placeholder', 'Message the AI…')}
                        className="max-h-32 flex-1 resize-none rounded-xl bg-gray-100 dark:bg-gray-900/60 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-600"
                    />
                    <button
                        type="submit"
                        disabled={busy || !draft.trim()}
                        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-green-600 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label={t('aiChat.send', 'Send')}
                    >
                        <PaperAirplaneIcon className="h-4 w-4" />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AIChatPanel;
