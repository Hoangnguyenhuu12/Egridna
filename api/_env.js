// Egridna: the database address under the names Vercel's Neon (and other
// Postgres) integrations use. The integration may name it DATABASE_URL,
// POSTGRES_URL, or put a custom prefix in front (STORAGE_DATABASE_URL...).
// The unpooled address is preferred: migrations and job locks need a
// direct connection. Files starting with "_" are not Vercel functions.
const NAMES = [
    'DATABASE_URL',
    'DATABASE_URL_UNPOOLED',
    'POSTGRES_URL_NON_POOLING',
    'POSTGRES_URL',
];

function resolveDatabaseUrl(env = process.env) {
    if (env.DATABASE_URL || env.DB_HOST) return env.DATABASE_URL || null;
    for (const name of NAMES) {
        if (env[name]) return env[name];
    }
    // A custom prefix: FOO_DATABASE_URL_UNPOOLED, FOO_POSTGRES_URL, ...
    const keys = Object.keys(env);
    for (const suffix of [
        '_DATABASE_URL_UNPOOLED',
        '_POSTGRES_URL_NON_POOLING',
        '_DATABASE_URL',
        '_POSTGRES_URL',
    ]) {
        const key = keys.find((k) => k.endsWith(suffix) && env[k]);
        if (key) return env[key];
    }
    return null;
}

// Sets DATABASE_URL from the first name found. Returns the name used.
function applyDatabaseUrl(env = process.env) {
    if (env.DATABASE_URL || env.DB_HOST) return 'DATABASE_URL';
    const url = resolveDatabaseUrl(env);
    if (!url) return null;
    env.DATABASE_URL = url;
    return 'found';
}

module.exports = { resolveDatabaseUrl, applyDatabaseUrl };
