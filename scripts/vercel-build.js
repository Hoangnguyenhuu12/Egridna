#!/usr/bin/env node
// Egridna: the build command for Vercel (see vercel.json). Builds the React
// app into dist/, then readies the database the way backend/cmd/start.sh
// does in Docker: create or upgrade the schema, run migrations, and create
// the first user from TUDUDI_USER_EMAIL / TUDUDI_USER_PASSWORD.
const { execSync, execFileSync } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
const backend = path.join(root, 'backend');
const env = { ...process.env, NODE_ENV: 'production' };

const run = (command, cwd = root) => {
    console.log(`\n> ${command}`);
    execSync(command, { cwd, env, stdio: 'inherit' });
};

if (!process.env.DATABASE_URL && !process.env.DB_HOST) {
    console.error(
        'DATABASE_URL is not set. Add your PostgreSQL address (for example from Neon) in the Vercel project settings, then redeploy.'
    );
    process.exit(1);
}

if (!process.env.TUDUDI_SESSION_SECRET) {
    console.error(
        'TUDUDI_SESSION_SECRET is not set. Add a long random string under Settings > Environment Variables in the Vercel project, then redeploy. Without it every sign-in breaks.'
    );
    process.exit(1);
}

run('npm run frontend:build');
run('node scripts/with-db-lock.js node scripts/db-prepare.js', backend);
run(
    'node scripts/with-db-lock.js npx sequelize-cli db:migrate --config config/database.js',
    backend
);

const email = (process.env.TUDUDI_USER_EMAIL || '').replace(/\s+/g, '');
const password = process.env.TUDUDI_USER_PASSWORD || '';
if (email && password) {
    console.log('\n> creating or updating the first user');
    execFileSync(
        process.execPath,
        ['scripts/user-create.js', email, password, 'true'],
        { cwd: backend, env, stdio: 'inherit' }
    );
}
