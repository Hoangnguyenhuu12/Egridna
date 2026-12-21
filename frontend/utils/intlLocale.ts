import i18n from 'i18next';

// The app's own language codes are not all valid locales (jp, ua), so map
// them before handing them to Intl / toLocale*String.
const INTL_LOCALE: Record<string, string> = { jp: 'ja', ua: 'uk' };

export const getIntlLocale = (): string => {
    const language = i18n.language || 'en';
    return INTL_LOCALE[language] || language;
};

/** Egridna: a day in a few letters, in the order of the language: "Dec 22", "22 thg 12". */
export const formatDayShort = (date: Date | number): string =>
    new Date(date).toLocaleDateString(getIntlLocale(), {
        month: 'short',
        day: 'numeric',
    });
