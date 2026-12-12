# Deployment guide

Eventix is a React SPA plus a FastAPI API. The API stores data in PostgreSQL
when a Postgres URL is configured and falls back to SQLite otherwise. That one
switch keeps local development and the test suite dependency-free while the
public deployment keeps durable data.

The public deployment is:

**https://eventix-event-booking.vercel.app**

| Piece | Host | Notes |
| --- | --- | --- |
| SPA | Vercel (Vite service) | SPA fallback for every non-API route |
| API | Vercel (FastAPI service) | `/api/*`, Python runtime |
| Database | Neon Postgres (Vercel Marketplace) | `DATABASE_URL` injected into Production + Preview |

---

## How the pieces fit

The root `vercel.json` declares two [Vercel Services](https://vercel.com/docs/services):

```json
{
  "services": {
    "frontend": { "root": "frontend/", "framework": "vite" },
    "backend": {
      "root": "backend/",
      "framework": "fastapi",
      "entrypoint": "app.main:app"
    }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "backend" } },
    { "source": "/(.*)", "destination": { "service": "frontend" } }
  ]
}
```

| Request | Service | Path the service sees |
| --- | --- | --- |
| `GET /` | frontend | `/` |
| `GET /bookings` | frontend | `/bookings` (SPA fallback) |
| `GET /api/events` | backend | `/api/events` |
| `POST /api/auth/login` | backend | `/api/auth/login` |

Because the browser calls the API on the same origin, no `VITE_API_URL` and no
CORS configuration is required. Pushing to `main` redeploys automatically when
the GitHub integration is connected.

### Database selection

`backend/app/config.py` resolves the database in this order:

1. `EVENTIX_DATABASE_URL`
2. `DATABASE_URL`
3. `POSTGRES_URL`
4. SQLite at `EVENTIX_DB` (or `/tmp/eventix.db` on Vercel, `backend/data/eventix.db` elsewhere)

On startup the app creates missing tables and indexes, ensures the admin
account exists, and seeds the 14-event demo catalogue **only when the events
table is empty**. Cold starts and redeploys therefore never overwrite data.

---

## Option A — Vercel Services + Neon (current live setup)

### 1. Import the repository

1. **Vercel → Add New → Project → Import** the GitHub repository.
2. Leave the root directory at the repository root. `vercel.json` supplies the
   service definitions, so do not set a custom build command or output
   directory in the dashboard.
3. Deploy.

### 2. Create the database

1. In the project, open **Storage → Integrations → Create Database**.
2. Choose **Neon** and continue with the default “Create New Neon Account”
   mode.
3. Pick the **Free** plan and a region close to the functions (`iad1` /
   Washington D.C. is the Vercel default).
4. On the confirmation step, accept the terms and click **Create**. Neon
   provisions a database named after the resource (for example `eventix-db`).
5. When the “Connect a Project” step appears, select this project and tick
   **Production** and **Preview**, then **Connect**.

The integration adds `DATABASE_URL`, `POSTGRES_URL`, `PGHOST`, `PGPASSWORD`
and related variables to the project. They are encrypted; the runtime reads
them normally.

### 3. Redeploy

Environment variables only reach new deployments. Open **Deployments → … →
Redeploy** (or push a commit). The first request after the redeploy creates the
schema, the admin account, the demo attendee and the catalogue.

### Notes

- Neon’s free tier includes 0.5 GB of storage and needs no card.
- Use the pooled connection string (`...-pooler...`). The backend disables
  server-side prepared statements so it is compatible with PgBouncer.
- `connect_timeout=10` keeps a cold or paused Neon compute from hanging a
  function indefinitely.

---

## Option B — single Docker service

The included `Dockerfile` builds the React app, copies it next to FastAPI, and
FastAPI serves the SPA with a history fallback. One URL serves the whole
product.

```powershell
docker build -t eventix .
docker run -p 8000:8000 -v eventix-data:/data `
  -e EVENTIX_JWT_SECRET="<long random string>" eventix
```

Open http://localhost:8000 — the API, docs (`/docs`) and the SPA are all there.
The volume keeps SQLite across restarts.

To use Postgres instead of the volume, pass `DATABASE_URL` and skip the volume:

```powershell
docker run -p 8000:8000 `
  -e DATABASE_URL="postgresql://user:password@host:5432/eventix?sslmode=require" `
  -e EVENTIX_JWT_SECRET="<long random string>" eventix
```

Railway, Fly.io and other container hosts work the same way: set
`DATABASE_URL`, or mount a volume at `/data` and set `EVENTIX_DB=/data/eventix.db`.

### Local Postgres

```powershell
$env:EVENTIX_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/eventix"
cd backend
..\.venv\Scripts\python -m app.seed
..\.venv\Scripts\python -m uvicorn app.main:app --reload
```

Without any Postgres URL the API uses SQLite at `backend/data/eventix.db`.

---

## Split deployment (optional)

`frontend/vercel.json` deploys the SPA on its own (Vite preset, output `dist`,
SPA rewrites). Point it at an API on another host:

```text
VITE_API_URL = https://<api-host>/api
```

Set it in **Settings → Environment Variables** for Production (and Preview),
then redeploy — Vite inlines the value at build time. On the API host allow the
Vercel origin:

```text
EVENTIX_CORS_ORIGINS=https://eventix-event-booking.vercel.app
```

`EVENTIX_CORS_ORIGIN_REGEX` already defaults to `https://.*\.vercel\.app`, so
preview URLs work without extra configuration.

---

## Environment variables

| Variable | Default | Used by | Purpose |
| --- | --- | --- | --- |
| `EVENTIX_DATABASE_URL` | — | API | Postgres URL. Highest priority; handy for local Postgres. |
| `DATABASE_URL` | — | API | Postgres URL injected by the Vercel Neon integration. |
| `POSTGRES_URL` | — | API | Fallback Postgres URL also injected by Neon. |
| `EVENTIX_DB` | `backend/data/eventix.db` (`/tmp/eventix.db` on Vercel) | API | SQLite file path when no Postgres URL is set. |
| `EVENTIX_AUTO_SEED` | `1` | API | Seed the demo catalogue when the database is empty. Set `0` to disable. |
| `EVENTIX_JWT_SECRET` | dev placeholder | API | JWT signing secret — always set in production. |
| `EVENTIX_ADMIN_EMAIL` | `admin@eventix.dev` | API | Seeded admin email. |
| `EVENTIX_ADMIN_PASSWORD` | `Admin@123` | API | Seeded admin password — change it in production. |
| `EVENTIX_CORS_ORIGINS` | localhost origins | API | Comma-separated allowed origins. |
| `EVENTIX_CORS_ORIGIN_REGEX` | `https://.*\.vercel\.app` | API | Regex for Vercel preview origins; set to an empty string to disable. |
| `VITE_API_URL` | `/api` | Frontend build | Full API prefix used by the browser. Not needed on Vercel Services. |
| `PORT` | `8000` | Container | Port uvicorn binds to; most hosts set this automatically. |

---

## Verifying a deployment

```powershell
# API health
Invoke-RestMethod https://<host>/api/health

# Events are seeded (the response is { "events": [...] })
(Invoke-RestMethod https://<host>/api/events).events.Count

# SPA deep link (should be 200, not 404)
(Invoke-WebRequest https://<host>/bookings -UseBasicParsing).StatusCode
```

Then sign in with `admin@eventix.dev / Admin@123` (or the password you set),
book a ticket, open **My Bookings**, and cancel it. Reload the page — the
cancellation and the restored seat count must persist.

---

## Troubleshooting

### `/` returns Vercel’s `404 NOT_FOUND`

1. **Settings → General → Root Directory** must be the repository root (or
   empty), **not** `frontend`.
2. Do not override the Build Command or Output Directory in the dashboard;
   `vercel.json` owns them.
3. **Deployments → Redeploy** after changing settings. A settings change alone
   does not rebuild an existing deployment.

### `500` on every `/api` route

- Check the function logs. A missing `DATABASE_URL` is not fatal (SQLite
  fallback), but an unreachable database is.
- If Neon has been idle, the first connection can take a few seconds; the
  client timeout is 10 seconds.

### Bookings disappear after a redeploy

The deployment is still using SQLite (`/tmp`) instead of Postgres. Confirm
`DATABASE_URL` exists in **Settings → Environment Variables** for the
environment you are testing and redeploy.
