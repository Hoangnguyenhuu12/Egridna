// Egridna: the Vercel entry point. vercel.json sends every API (and OAuth,
// CalDAV) request here; the React app itself is served as static files from
// dist/. The Express app is the same one `node backend/app.js` runs.
const app = require('../backend/app');

module.exports = async (req, res) => {
    try {
        await app.prepareForServerless();
    } catch (error) {
        console.error('Egridna could not start:', error);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Server failed to start' }));
        return;
    }
    return app(req, res);
};
