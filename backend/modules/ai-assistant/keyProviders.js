'use strict';

// Egridna: people paste only their API key. The key's prefix tells which
// service it belongs to, so the address and a model that can call tools
// are filled in for them. Someone who wants another model can still set
// one under "Advanced" in Settings → AI.
const PROVIDERS = [
    {
        id: 'openrouter',
        name: 'OpenRouter',
        test: (key) => key.startsWith('sk-or-'),
        baseURL: 'https://openrouter.ai/api/v1',
        model: 'google/gemini-2.5-flash',
    },
    {
        id: 'gemini',
        name: 'Google Gemini',
        test: (key) => key.startsWith('AIza'),
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        model: 'gemini-2.5-flash',
    },
    {
        id: 'groq',
        name: 'Groq',
        test: (key) => key.startsWith('gsk_'),
        baseURL: 'https://api.groq.com/openai/v1',
        model: 'llama-3.3-70b-versatile',
    },
    {
        id: 'openai',
        name: 'OpenAI',
        test: (key) => key.startsWith('sk-'),
        baseURL: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini',
    },
];

function detectProvider(key) {
    if (typeof key !== 'string') return null;
    const trimmed = key.trim();
    return PROVIDERS.find((p) => p.test(trimmed)) || null;
}

// Which known service an address belongs to, for showing it in Settings.
function providerForBaseUrl(baseURL) {
    if (!baseURL) return null;
    return PROVIDERS.find((p) => p.baseURL === baseURL) || null;
}

// Sorts a provider error into what the person can do about it.
// invalid: the key is wrong, revoked or not allowed; quota: the key works
// but its plan is used up for now; other: the service could not be reached.
function classifyKeyError(error) {
    const status = error?.status ?? error?.response?.status;
    const text = String(error?.message || '').toLowerCase();
    if (status === 401 || status === 403) return 'invalid';
    if (
        status === 400 &&
        /api[ _-]?key|unauthori[sz]ed|permission|invalid.*key/.test(text)
    ) {
        return 'invalid';
    }
    if (status === 429 || /quota|rate limit|resource.?exhausted/.test(text)) {
        return 'quota';
    }
    return 'other';
}

module.exports = {
    PROVIDERS,
    detectProvider,
    providerForBaseUrl,
    classifyKeyError,
};
