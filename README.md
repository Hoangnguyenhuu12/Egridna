<div align="center">
  <img src="public/wide-logo-readme.png" alt="Egridna" width="400">
</div>

# Egridna

**Egridna** is a personal, self-hosted task manager that rewards you: plan your tasks and habits, earn coins when you finish them, and spend the coins on rewards you set for yourself.

Made by **Huu Hoang**. Egridna is built on [tududi](https://github.com/chrisvel/tududi) by Chris Veleris (MIT licence).

## Features

- **Layered planning**: Areas → Goals → Projects → Tasks → Subtasks, with tags, notes and an Inbox for quick capture.
- **Today and Upcoming**: plan your day, repeating tasks, due dates and "defer until".
- **Habits**: streaks, counts and a schedule for each habit.
- **Coins and rewards** (Egridna's own part): finishing a task earns coins and fills your level bar; create your own rewards and trade coins for them.
- **Try it without an account**: a guest gets a temporary account with sample tasks, removed after 24 hours without use; add an email and password to keep the data.
- **Avatar ring by account state**: red for a guest, yellow for an unverified email, green for a verified one.
- **Make it yours**: light and dark mode, Unsplash backgrounds in four themes, or up to 5 pictures of your own (with a sharpness check before upload).
- **English and Vietnamese**, switched with the EN/VI button next to the light/dark button.
- Installable as an app (PWA), Excel import and export, CalDAV calendar sync, Telegram and notifications.

## Run it locally

You need **Node.js** (a recent LTS), **Docker** (for PostgreSQL) and **Git**.

```bash
git clone https://github.com/Hoangnguyenhuu12/Egridna.git
cd Egridna
npm install
docker compose -f docker-compose.dev.yml up -d db
```

Create `backend/.env` with the database address, for example:

```
DATABASE_URL=postgres://tududi:tududi@localhost:5432/tududi_dev
```

Then set up the database, create an account and start:

```bash
npm run db:init
npm run user:create
npm start
```

Open http://localhost:8080 for the app; the API runs on port 3002.

### On Windows

A few npm scripts use Linux shell syntax and do not run in PowerShell or cmd:

- `npm run db:migrate`: run `cd backend`, `$env:NODE_ENV='development'`, `node scripts/db-migrate.js` instead.
- `npm run lint`: call `npx eslint "frontend/**/*.{js,jsx,ts,tsx}"` and `cd backend; npx eslint .` directly.

## Deploying

See [docs/deploy.md](docs/deploy.md). Egridna is one Node server plus PostgreSQL, so it runs on any host that runs Docker or Node (Render, Railway, Fly.io, a VPS).

## Repository layout

| Path | What is in it |
|------|---------------|
| `frontend/` | React 18 + TypeScript app, Tailwind CSS |
| `backend/` | Express + Sequelize API on PostgreSQL, one folder per feature in `backend/modules/` |
| `public/` | Static files: logos, fonts, backgrounds, translations (`public/locales`) |
| `scripts/` | Build helpers (logos, favicons, release scripts) |
| `e2e/` | Playwright end-to-end tests |
| `docs/` | Technical docs; `docs/deploy.md` for hosting; `docs/tududi/` keeps upstream blog posts and screenshots |
| `.github/` | CI workflows, contributing guide, security policy, code of conduct |

Every Egridna change is marked with an `Egridna:` comment; find them with `grep -rn "Egridna:"`. `CLAUDE.md` is the guide for people and AI tools reading the code.

## Fonts and pictures

- Text: [Inter](https://fonts.google.com/specimen/Inter) for the whole interface, [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) for code, [Archivo Black](https://fonts.google.com/specimen/Archivo+Black) for the "Egridna" name in the logo. All are Google Fonts (SIL OFL), stored in `public/fonts`, so no request goes to Google's servers.
- Backgrounds: from [Unsplash](https://unsplash.com), with the photographer credited on the page.

## Licence

MIT. See [LICENSE](LICENSE): it keeps the credit for the tududi team alongside Huu Hoang's changes.
