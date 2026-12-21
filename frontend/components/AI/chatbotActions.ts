// Egridna: what the chat assistant may do on the page. The assistant's
// answer can carry one action ({ name, params }); it runs only if its name
// and params are listed here. Nothing else is ever clicked, evaluated or
// guessed. The same names are in backend/modules/ai-chat/chatbotKnowledge.json
// (a test checks the two lists agree).

export interface ChatbotAction {
    name: string;
    params?: Record<string, unknown>;
}

// navigate: page name -> address in the app.
export const CHATBOT_PAGES: Record<string, string> = {
    today: '/today',
    plan_day: '/today/plan',
    upcoming: '/upcoming',
    tasks: '/tasks',
    inbox: '/inbox',
    habits: '/habits',
    rewards: '/rewards',
    projects: '/projects',
    areas: '/areas',
    goals: '/goals',
    notes: '/notes',
    tags: '/tags',
    calendar: '/calendar',
    roadmap: '/roadmap',
    kanban: '/kanban',
    eisenhower: '/eisenhower',
    productivity: '/insights/productivity',
    daily_brief: '/insights/daily-brief',
    templates: '/templates',
    people: '/people',
    backup: '/backup',
    settings: '/profile',
    about: '/about',
};

// navigate to settings: section name -> the Settings tab it opens.
export const CHATBOT_SETTINGS_SECTIONS: Record<string, string> = {
    general: 'general',
    appearance: 'appearance',
    security: 'security',
    notifications: 'notifications',
    ai: 'ai-assistant',
    features: 'features',
};

// open_create: the app's own "new …" forms.
export const CHATBOT_CREATE_KINDS = [
    'task',
    'note',
    'project',
    'habit',
    'area',
    'goal',
    'tag',
] as const;
export type ChatbotCreateKind = (typeof CHATBOT_CREATE_KINDS)[number];

export const CHATBOT_THEMES = ['dark', 'light'] as const;
export type ChatbotTheme = (typeof CHATBOT_THEMES)[number];

export const CHATBOT_ACTION_NAMES = [
    'navigate',
    'open_create',
    'set_theme',
] as const;

// The page layout says how to do each kind of action while it is shown.
export interface ChatbotRunner {
    navigate: (path: string) => void;
    openCreate: (kind: ChatbotCreateKind) => void;
    setTheme: (mode: ChatbotTheme) => void;
}

let runner: ChatbotRunner | null = null;

// Called by the layout; returns the function that removes it again.
export function setChatbotRunner(next: ChatbotRunner): () => void {
    runner = next;
    return () => {
        if (runner === next) runner = null;
    };
}

export type ChatbotActionResult = 'done' | 'not_allowed' | 'unavailable';

// Turns an action into what it does, or null when it is not on the list.
export function resolveChatbotAction(
    action: ChatbotAction
):
    | { kind: 'navigate'; path: string }
    | { kind: 'open_create'; createKind: ChatbotCreateKind }
    | { kind: 'set_theme'; mode: ChatbotTheme }
    | null {
    const params = action.params || {};
    if (action.name === 'navigate') {
        const page = String(params.page || '');
        if (!Object.prototype.hasOwnProperty.call(CHATBOT_PAGES, page)) {
            return null;
        }
        let path = CHATBOT_PAGES[page];
        const section = params.section ? String(params.section) : '';
        if (page === 'settings' && section) {
            if (
                !Object.prototype.hasOwnProperty.call(
                    CHATBOT_SETTINGS_SECTIONS,
                    section
                )
            ) {
                return null;
            }
            path = `${path}?section=${CHATBOT_SETTINGS_SECTIONS[section]}`;
        }
        return { kind: 'navigate', path };
    }
    if (action.name === 'open_create') {
        const kind = String(params.kind || '') as ChatbotCreateKind;
        return CHATBOT_CREATE_KINDS.includes(kind)
            ? { kind: 'open_create', createKind: kind }
            : null;
    }
    if (action.name === 'set_theme') {
        const mode = String(params.mode || '') as ChatbotTheme;
        return CHATBOT_THEMES.includes(mode)
            ? { kind: 'set_theme', mode }
            : null;
    }
    return null;
}

export function runChatbotAction(action: ChatbotAction): ChatbotActionResult {
    const resolved = resolveChatbotAction(action);
    if (!resolved) return 'not_allowed';
    if (!runner) return 'unavailable';
    try {
        if (resolved.kind === 'navigate') runner.navigate(resolved.path);
        else if (resolved.kind === 'open_create')
            runner.openCreate(resolved.createKind);
        else runner.setTheme(resolved.mode);
        return 'done';
    } catch {
        return 'unavailable';
    }
}
