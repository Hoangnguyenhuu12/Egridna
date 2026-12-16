'use strict';

// Egridna: some dependencies (jose, marked) ship only as ES modules. Node
// 22.12+ can require() them, but the Vercel function loader cannot, so the
// serverless entry (api/index.js) imports them first with preload(), and
// code reads them with load(). Everywhere else load() is a plain require.
const loaded = new Map();

async function preload(names) {
    for (const name of names) {
        if (!loaded.has(name)) loaded.set(name, await import(name));
    }
}

function load(name) {
    if (loaded.has(name)) return loaded.get(name);
    return require(name);
}

module.exports = { preload, load };
