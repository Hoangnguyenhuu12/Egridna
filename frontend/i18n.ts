import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import Backend from 'i18next-http-backend';
import LanguageDetector from 'i18next-browser-languagedetector';
import { getLocalesPath } from './config/paths';

// Nothing renders until the first translation file has loaded or failed, so
// a request that stalls (a proxy or a flaky mobile connection) must not leave
// the page blank: give up after a few seconds and fall back to English.
const LOCALE_TIMEOUT_MS = 5000;

const fetchWithTimeout = (
    input: RequestInfo | URL,
    init?: RequestInit
): Promise<Response> => {
    if (typeof AbortController === 'undefined') return fetch(input, init);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LOCALE_TIMEOUT_MS);
    return fetch(input, { ...init, signal: controller.signal }).finally(() =>
        clearTimeout(timer)
    );
};

const i18nInstance = i18n
    .use(Backend)
    .use(LanguageDetector)
    .use(initReactI18next);

i18nInstance.init({
    fallbackLng: 'en',
    debug: false,
    load: 'languageOnly',
    supportedLngs: [
        'en',
        'es',
        'el',
        'jp',
        'ua',
        'de',
        'it',
        'fr',
        'ru',
        'tr',
        'ko',
        'vi',
        'ar',
        'nl',
        'ro',
        'zh',
        'pt',
        'id',
        'no',
        'fi',
        'da',
        'sv',
        'pl',
        'bg',
        'sl',
        'sk',
    ],
    nonExplicitSupportedLngs: true,
    detection: {
        order: ['querystring', 'cookie', 'localStorage', 'navigator'],
        lookupQuerystring: 'lng',
        lookupCookie: 'i18next',
        lookupLocalStorage: 'i18nextLng',
        caches: ['localStorage', 'cookie'],
        // Egridna: a browser set to "en-US" must ask for the "en" files;
        // there is no en-US folder, so that request returned a web page.
        convertDetectedLanguage: (lng: string) => lng.split('-')[0],
    },
    interpolation: {
        escapeValue: false,
    },
    defaultNS: 'translation',
    ns: ['translation'],
    // The default (5 retries, doubling from 350ms) holds the page blank
    // for about 11 seconds when the locale files cannot be reached.
    maxRetries: 1,
    backend: {
        loadPath: getLocalesPath('{{lng}}/{{ns}}.json'),
        queryStringParams: { v: '2' },
        alternateFetch: fetchWithTimeout,
        requestOptions: {
            cache: 'default',
            credentials: 'same-origin',
            mode: 'cors',
        },
    },
});

// Egridna: the file of a language is always loaded before the app changes to
// it, so there is nothing left to load here. Use switchLanguage() to change it.
i18n.on('languageChanged', (lng) => {
    document.documentElement.lang = lng;
});

export default i18n;
