import names from '../../backend/modules/rewards/suggestionNames.json';

// Egridna: the ready-made habits, tasks and rewards have a name in both
// languages. The server renames them when the language is saved; this does the
// same to the lists already on screen, so they need no reload.

const LANGUAGE_EVENT = 'egridna:language';

type Language = 'vi' | 'en';

const pairs = Object.values(names) as Record<Language, string>[];
const renames: Record<Language, Map<string, string>> = {
    vi: new Map(pairs.map((pair) => [pair.en, pair.vi])),
    en: new Map(pairs.map((pair) => [pair.vi, pair.en])),
};

const rename = (value: unknown, to: Map<string, string>): unknown => {
    if (Array.isArray(value)) {
        let changed = false;
        const next = value.map((item) => {
            const renamed = rename(item, to);
            if (renamed !== item) changed = true;
            return renamed;
        });
        return changed ? next : value;
    }
    // Plain data only: a Date or a Map is left alone.
    if (!value || Object.getPrototypeOf(value) !== Object.prototype) {
        return value;
    }
    const source = value as Record<string, unknown>;
    let next = source;
    for (const key of Object.keys(source)) {
        const current = source[key];
        const isName =
            typeof current === 'string' &&
            (key === 'name' || key === 'original_name' || key === 'title');
        const renamed = isName
            ? (to.get(current as string) ?? current)
            : rename(current, to);
        if (renamed !== current) {
            if (next === source) next = { ...source };
            next[key] = renamed;
        }
    }
    return next;
};

/** The same data with ready-made names in this language; the same object if
 * nothing changed. */
export const renameReadyMade = <T>(value: T, language: string): T => {
    const to = renames[language as Language];
    if (!to) return value;
    if (typeof value === 'string') return (to.get(value) ?? value) as T;
    return rename(value, to) as T;
};

export const announceLanguage = (language: string): void => {
    window.dispatchEvent(
        new CustomEvent<string>(LANGUAGE_EVENT, { detail: language })
    );
};

export const onLanguage = (listener: (language: string) => void) => {
    const handle = (event: Event) =>
        listener((event as CustomEvent<string>).detail);
    window.addEventListener(LANGUAGE_EVENT, handle);
    return () => window.removeEventListener(LANGUAGE_EVENT, handle);
};
