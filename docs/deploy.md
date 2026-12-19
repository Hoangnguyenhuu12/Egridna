# Deploying Egridna

Egridna is a Node server (Express, which also serves the built React app) plus a PostgreSQL database. On a normal server it keeps uploaded files on disk and runs scheduled jobs in the background; on Vercel it does both differently (below).

## Option A: Vercel + Neon (free)

Egridna has a Vercel mode, switched on by itself when it runs there:

- the API runs as one Vercel function (`api/index.js`), the React app as static files;
- uploaded pictures and attachments are saved in the database (`stored_files`), because the function's disk is wiped between runs;
- scheduled jobs (reminders, repeating tasks, summaries) catch up shortly after you use the app, and once a day through Vercel Cron.

### 1. Database on Neon

1. Sign in to [neon.tech](https://neon.tech) and create a project (pick a region close to you, e.g. Singapore).
2. On the dashboard, **Connect**, turn **Connection pooling off**, and copy the connection string. It looks like `postgresql://user:password@ep-....neon.tech/neondb?sslmode=require`.

Shortcut: create the Vercel project first (step 2, it will fail to build without a database), then in the project open **Storage → Create Database → Neon**. Vercel creates the Neon database and adds `DATABASE_URL` to the project for you; redeploy after that.

Supabase works too (it is also PostgreSQL): use its **pooler** connection string (port 6543) as `DATABASE_URL`. A free Supabase project is paused after about a week without use and has to be restored by hand, which Neon does not do.

### 2. Project on Vercel

1. Sign in to [vercel.com](https://vercel.com) with GitHub, **Add New → Project**, import `Egridna`.
2. Leave the framework as **Other**; `vercel.json` already sets the build command and output folder.
3. Under **Environment Variables**, add:

   | Name | Value |
   |------|-------|
   | `DATABASE_URL` | the Neon connection string |
   | `TUDUDI_SESSION_SECRET` | a long random string (`openssl rand -hex 64`) |
   | `TUDUDI_USER_EMAIL` | your sign-in email |
   | `TUDUDI_USER_PASSWORD` | your sign-in password |
   | `CRON_SECRET` | another random string; Vercel Cron sends it so only Vercel can start the daily run |
   | `DB_POOL_MAX` | `3` |

4. **Deploy**. The build creates the tables and your account in Neon, then publishes the site at `https://<project>.vercel.app`.
5. Open the address and sign in. Add `TUDUDI_ALLOWED_ORIGINS` with that address if you use the API from another site.

### What is different on Vercel

- Reminders and repeating tasks run when you open the app, and every day at 14:00 UTC (21:00 in Vietnam) even if you do not. On Vercel's free plan that daily run can start up to an hour late. A habit reminder set for 21:00 is sent by it; a habit reminder set for another time is only sent if the app is used within an hour of it.
- Uploads are limited to 4 MB per file (Vercel's limit); background photos larger than that are shrunk in the browser first.
- Files count toward Neon's free storage, along with your data.
- The first request after a quiet spell takes a few seconds while the function starts.
- Telegram polling and CalDAV background sync do not run.

### If the sign-in page says it cannot load the sign-in options

The API function is not answering. Open `https://<project>.vercel.app/api/health`:

- `Missing settings: ...` names what to add under **Settings → Environment Variables**; redeploy afterwards.
- `Server failed to start`, or a Vercel error page: open the project's **Logs** tab (or **Deployments → the deployment → Functions**) and look for the line starting with `Egridna could not start`.

## Option B: Render

1. Sign in to [render.com](https://render.com) with GitHub.
2. **New → PostgreSQL**. Create it, then copy its **Internal Database URL**.
3. **New → Web Service**, pick the `Egridna` repository. Render finds the `Dockerfile`; keep the Docker runtime.
4. Under **Environment**, add:

   | Name | Value |
   |------|-------|
   | `DATABASE_URL` | the Internal Database URL from step 2 |
   | `TUDUDI_SESSION_SECRET` | a long random string (`openssl rand -hex 64`) |
   | `TUDUDI_USER_EMAIL` | your sign-in email |
   | `TUDUDI_USER_PASSWORD` | your sign-in password |
   | `TUDUDI_ALLOWED_ORIGINS` | the service address, e.g. `https://egridna.onrender.com` |
   | `TUDUDI_TRUST_PROXY` | `true` |

5. Under **Disks**, add a disk mounted at `/app/uploads` so uploaded pictures survive restarts (needs a paid instance type).
6. **Create Web Service**. The first build takes a few minutes; the health check is `/api/health`. Then open the address and sign in.

## Option C: Railway

1. Sign in to [railway.com](https://railway.com) with GitHub, **New Project → Deploy from GitHub repo → Egridna**.
2. **+ New → Database → PostgreSQL**. In the Egridna service's variables, set `DATABASE_URL` to `${{Postgres.DATABASE_URL}}`.
3. Add the other variables from the table above, with `TUDUDI_ALLOWED_ORIGINS` set to the domain Railway gives the service (**Settings → Networking → Generate Domain**).
4. Add a **Volume** mounted at `/app/uploads`.

## Option D: your own server (VPS)

```bash
git clone https://github.com/Hoangnguyenhuu12/Egridna.git
cd Egridna
cp .env.example .env    # fill in the values from the table above, plus DB_PASSWORD
docker compose up -d --build
```

`docker-compose.yml` starts PostgreSQL and Egridna together (it builds `DATABASE_URL` from `DB_PASSWORD`, so leave `DATABASE_URL` out here) and keeps uploads in `./uploads`. Put Caddy or Nginx in front for HTTPS and set `TUDUDI_TRUST_PROXY=true`.

## After the first deploy

- Pushing to `main` redeploys on Render and Railway.
- Back up the database regularly; see [backups.md](backups.md).
- Prices and free tiers change; check the host's pricing page before you pick one.
