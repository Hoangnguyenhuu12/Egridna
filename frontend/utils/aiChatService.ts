import { getApiPath } from '../config/paths';
import { getCsrfToken } from './csrfService';

// Egridna: the chat with AI (backend/modules/ai-chat).

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

// A delete the AI asked for, waiting for the user's yes.
export interface PendingAction {
    tool: string;
    args: Record<string, unknown>;
    label: string | null;
}

export interface ChatResult {
    reply: string;
    actions: { tool: string; ok: boolean }[];
    pending: PendingAction[];
    incomplete?: boolean;
}

export class ChatError extends Error {
    code: string | null;
    constructor(message: string, code: string | null) {
        super(message);
        this.code = code;
    }
}

async function post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(getApiPath(path), {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': await getCsrfToken(),
        },
        body: JSON.stringify(body),
    });
    if (!response.ok) {
        let message = 'Something went wrong.';
        let code: string | null = null;
        try {
            const data = await response.json();
            message = data.error || data.message || message;
            code = data.code || null;
        } catch {
            // keep the plain message
        }
        throw new ChatError(message, code);
    }
    return (await response.json()) as T;
}

export const sendChat = (messages: ChatMessage[]) =>
    post<ChatResult>('ai-chat', { messages });

export const confirmChatAction = (action: PendingAction) =>
    post<{ ok: boolean }>('ai-chat/confirm', {
        tool: action.tool,
        args: action.args,
    });
