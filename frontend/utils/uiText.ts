import i18next from 'i18next';

/** Egridna: a text of the app for code that is not a React component. */
export const uiText = (key: string, fallback: string): string =>
    i18next.t(`ui.${key}`, fallback) || fallback;
