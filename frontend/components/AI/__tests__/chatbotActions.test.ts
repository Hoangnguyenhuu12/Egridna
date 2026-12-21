import {
    CHATBOT_CREATE_KINDS,
    CHATBOT_PAGES,
    CHATBOT_SETTINGS_SECTIONS,
    CHATBOT_THEMES,
    resolveChatbotAction,
    runChatbotAction,
    setChatbotRunner,
} from '../chatbotActions';
import knowledge from '../../../../backend/modules/ai-chat/chatbotKnowledge.json';

type ToolSpec = {
    function: {
        name: string;
        parameters: { properties: Record<string, { enum?: string[] }> };
    };
};

const toolEnum = (tool: string, param: string): string[] =>
    (knowledge.tools as ToolSpec[]).find((t) => t.function.name === tool)!
        .function.parameters.properties[param].enum || [];

describe('chatbot actions', () => {
    it('lists the same actions as the server', () => {
        expect(toolEnum('ui_navigate', 'page').sort()).toEqual(
            Object.keys(CHATBOT_PAGES).sort()
        );
        expect(Object.keys(knowledge.actions.pages).sort()).toEqual(
            Object.keys(CHATBOT_PAGES).sort()
        );
        expect(toolEnum('ui_navigate', 'section').sort()).toEqual(
            Object.keys(CHATBOT_SETTINGS_SECTIONS).sort()
        );
        expect(toolEnum('ui_open_create', 'kind').sort()).toEqual(
            [...CHATBOT_CREATE_KINDS].sort()
        );
        expect(toolEnum('ui_set_theme', 'mode').sort()).toEqual(
            [...CHATBOT_THEMES].sort()
        );
    });

    it('turns allowed actions into what they do', () => {
        expect(
            resolveChatbotAction({
                name: 'navigate',
                params: { page: 'rewards' },
            })
        ).toEqual({ kind: 'navigate', path: '/rewards' });
        expect(
            resolveChatbotAction({
                name: 'navigate',
                params: { page: 'settings', section: 'ai' },
            })
        ).toEqual({
            kind: 'navigate',
            path: '/profile?section=ai-assistant',
        });
    });

    it('refuses anything not on the list', () => {
        for (const action of [
            { name: 'navigate', params: { page: 'https://evil.example' } },
            { name: 'navigate', params: { page: '__proto__' } },
            { name: 'navigate', params: { page: 'settings', section: 'x' } },
            { name: 'open_create', params: { kind: 'user' } },
            { name: 'set_theme', params: { mode: 'pink' } },
            { name: 'eval', params: { code: 'alert(1)' } },
        ]) {
            expect(resolveChatbotAction(action)).toBeNull();
            expect(runChatbotAction(action)).toBe('not_allowed');
        }
    });

    it('runs through the page, and says when no page can', () => {
        expect(
            runChatbotAction({ name: 'navigate', params: { page: 'habits' } })
        ).toBe('unavailable');

        const runner = {
            navigate: jest.fn(),
            openCreate: jest.fn(),
            setTheme: jest.fn(),
        };
        const remove = setChatbotRunner(runner);
        expect(
            runChatbotAction({ name: 'navigate', params: { page: 'habits' } })
        ).toBe('done');
        expect(runner.navigate).toHaveBeenCalledWith('/habits');
        runChatbotAction({ name: 'open_create', params: { kind: 'habit' } });
        expect(runner.openCreate).toHaveBeenCalledWith('habit');
        runChatbotAction({ name: 'set_theme', params: { mode: 'dark' } });
        expect(runner.setTheme).toHaveBeenCalledWith('dark');
        remove();
    });
});
