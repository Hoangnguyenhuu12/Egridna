// Egridna: the Vercel entry point. vercel.json sends every API (and OAuth,
// CalDAV) request here; the React app itself is served as static files from
// dist/. The Express app is the same one `node backend/app.js` runs.

require('./_env').applyDatabaseUrl();

// Settings the app cannot run without. Shown by name (never by value) so a
// missing one is easy to spot at /api/health.
const missingSettings = () =>
    [
        !process.env.DATABASE_URL && !process.env.DB_HOST && 'DATABASE_URL',
        !process.env.TUDUDI_SESSION_SECRET && 'TUDUDI_SESSION_SECRET',
    ].filter(Boolean);

const fail = (res, body) => {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(body));
};

let app = null;

module.exports = async (req, res) => {
    const missing = missingSettings();
    if (missing.length) {
        return fail(res, {
            error: `Missing settings: ${missing.join(', ')}. Add them in the Vercel project under Settings > Environment Variables, then redeploy.`,
        });
    }
    try {
        if (!app) {
            // ES-module-only packages, imported before the app requires them.
            await require('../backend/shared/esm').preload(['jose', 'marked']);
            app = require('../backend/app');
        }
        await app.prepareForServerless();
    } catch (error) {
        console.error('Egridna could not start:', error);
        return fail(res, {
            error: 'Server failed to start. See the function logs in Vercel for the reason.',
        });
    }
    return app(req, res);
};
