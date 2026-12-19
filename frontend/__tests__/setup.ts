// Jest setup for frontend tests
import '@testing-library/jest-dom';

// jsdom doesn't expose TextEncoder/TextDecoder, but react-router-dom requires
// them at import time. Polyfill from Node's util module.
import { TextEncoder, TextDecoder } from 'util';

if (typeof (globalThis as any).TextEncoder === 'undefined') {
    (globalThis as any).TextEncoder = TextEncoder;
}
if (typeof (globalThis as any).TextDecoder === 'undefined') {
    (globalThis as any).TextDecoder = TextDecoder;
}

// jsdom has no fetch, and i18n.ts asks for its translations as soon as it has
// started, at a moment no test controls. Without this, a slow machine fails
// whichever test is running then. Tests that need an answer mock their own.
if (typeof (globalThis as any).fetch === 'undefined') {
    (globalThis as any).fetch = () =>
        Promise.reject(new Error('No fetch in this test'));
}
