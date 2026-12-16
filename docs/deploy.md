# Deploying Egridna

Egridna is one long-running Node server (Express, which also serves the built React app) plus a PostgreSQL database. It also keeps uploaded files (avatars, backgrounds, attachments) on disk and runs scheduled jobs (recurring tasks, reminders).

## Why not Vercel

Vercel runs code as short-lived serverless functions. That does not fit Egridna as it is:

- the scheduled jobs (node-cron) never run, because nothing stays running;
- uploaded files written to disk are lost after each request;
- the app is built as one Express server, not as separate functions.

Making it work on Vercel would mean rewriting uploads to object storage, moving the scheduler to Vercel Cron, and splitting the server. Use a host that runs a container instead. The repo already has a `Dockerfile`, so any of these work.

## Option A: Render (simplest)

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

## Option B: Railway

1. Sign in to [railway.com](https://railway.com) with GitHub, **New Project → Deploy from GitHub repo → Egridna**.
2. **+ New → Database → PostgreSQL**. In the Egridna service's variables, set `DATABASE_URL` to `${{Postgres.DATABASE_URL}}`.
3. Add the other variables from the table above, with `TUDUDI_ALLOWED_ORIGINS` set to the domain Railway gives the service (**Settings → Networking → Generate Domain**).
4. Add a **Volume** mounted at `/app/uploads`.

## Option C: your own server (VPS)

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
