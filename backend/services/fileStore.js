const fs = require('fs');
const path = require('path');
const { getConfig } = require('../config/config');

// Egridna: on a serverless host (Vercel) the uploads folder lives in /tmp,
// which is empty when a new instance starts and is not shared between
// instances. The rest of the app keeps reading and writing that folder as
// usual; this module mirrors it into the stored_files table:
//
//   syncDown() before a request: fetch files that are missing or older
//              here, and drop files another instance deleted;
//   syncUp()   after a request that may have changed files: save new or
//              changed files and remove deleted ones.
//
// `known` remembers what this instance last agreed with the database about,
// so a file written here but not saved yet is never mistaken for a delete.

const known = new Map(); // relative path -> { size, mtimeMs, updatedAt }
let pending = Promise.resolve();

const isEnabled = () => {
    const config = getConfig();
    if (process.env.EGRIDNA_FILE_STORE === 'database') return true;
    if (process.env.EGRIDNA_FILE_STORE === 'disk') return false;
    return Boolean(config.serverless);
};

const root = () => getConfig().uploadPath;
const toRel = (abs) => path.relative(root(), abs).split(path.sep).join('/');
const toAbs = (rel) => path.join(root(), ...rel.split('/'));

const model = () => require('../models').StoredFile;

async function walk(dir, out = []) {
    let entries;
    try {
        entries = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch (error) {
        if (error.code === 'ENOENT') return out;
        throw error;
    }
    for (const entry of entries) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(abs, out);
        else if (entry.isFile()) out.push(abs);
    }
    return out;
}

async function doSyncDown() {
    const StoredFile = model();
    const rows = await StoredFile.findAll({
        attributes: ['path', 'size', 'updated_at'],
        raw: true,
    });
    const inDb = new Set();
    for (const row of rows) {
        inDb.add(row.path);
        const updatedAt = new Date(row.updated_at).getTime();
        const mine = known.get(row.path);
        if (mine && mine.updatedAt >= updatedAt) continue;
        const full = await StoredFile.findByPk(row.path, {
            attributes: ['data'],
            raw: true,
        });
        if (!full) continue;
        const abs = toAbs(row.path);
        await fs.promises.mkdir(path.dirname(abs), { recursive: true });
        await fs.promises.writeFile(abs, full.data);
        const stat = await fs.promises.stat(abs);
        known.set(row.path, {
            size: stat.size,
            mtimeMs: stat.mtimeMs,
            updatedAt,
        });
    }
    for (const [rel, mine] of known) {
        if (inDb.has(rel)) continue;
        // Deleted by another instance: remove it here unless it was changed
        // here since, in which case syncUp will save it again.
        const abs = toAbs(rel);
        try {
            const stat = await fs.promises.stat(abs);
            if (stat.mtimeMs !== mine.mtimeMs) continue;
            await fs.promises.unlink(abs);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
        known.delete(rel);
    }
}

async function doSyncUp() {
    const StoredFile = model();
    const seen = new Set();
    for (const abs of await walk(root())) {
        const rel = toRel(abs);
        seen.add(rel);
        const stat = await fs.promises.stat(abs);
        const mine = known.get(rel);
        if (mine && mine.size === stat.size && mine.mtimeMs === stat.mtimeMs) {
            continue;
        }
        const data = await fs.promises.readFile(abs);
        await StoredFile.upsert({ path: rel, data, size: data.length });
        const saved = await StoredFile.findByPk(rel, {
            attributes: ['updated_at'],
            raw: true,
        });
        known.set(rel, {
            size: stat.size,
            mtimeMs: stat.mtimeMs,
            updatedAt: saved
                ? new Date(saved.updated_at).getTime()
                : Date.now(),
        });
    }
    for (const rel of [...known.keys()]) {
        if (seen.has(rel)) continue;
        await StoredFile.destroy({ where: { path: rel } });
        known.delete(rel);
    }
}

// Runs one sync at a time, in order, so a save and a fetch never overlap.
const queue = (fn) => {
    const run = pending.then(fn, fn);
    pending = run.catch((error) =>
        console.error('Stored files sync failed:', error)
    );
    return run;
};

const syncDown = () => queue(doSyncDown);
const syncUp = () => queue(doSyncUp);

// Lets work go on after the response on Vercel: the same hook the
// @vercel/functions package reads. Elsewhere the promise just runs.
const waitUntil = (promise) => {
    const ctx = globalThis[Symbol.for('@vercel/request-context')];
    const value = ctx && typeof ctx.get === 'function' ? ctx.get() : null;
    if (value && typeof value.waitUntil === 'function') {
        value.waitUntil(promise);
    }
    return promise;
};

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Express middleware: a no-op unless the database file store is on.
const middleware = () => async (req, res, next) => {
    if (!isEnabled()) return next();
    try {
        await syncDown();
    } catch (error) {
        console.error('Could not fetch stored files:', error);
    }
    if (MUTATING.has(req.method)) {
        res.on('finish', () => {
            waitUntil(syncUp().catch(() => undefined));
        });
    }
    next();
};

module.exports = {
    isEnabled,
    syncDown,
    syncUp,
    waitUntil,
    middleware,
    _known: known,
};
