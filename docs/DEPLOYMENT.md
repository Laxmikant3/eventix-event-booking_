# Deployment guide

Eventix is a React SPA plus a FastAPI + SQLite API. It ships in two deployment
shapes:

| Option | Best for | What you get |
| --- | --- | --- |
| **A. Vercel Services** (live default) | One public URL, zero servers | SPA + API in one project; SQLite lives in `/tmp` per function instance |
| **B. Single Docker service** | Data that must survive restarts | UI + API on one URL with a persistent SQLite volume |

The public deployment is:

**https://eventix-event-booking.vercel.app**

---

## What the 404 was

`https://eventix-event-booking.vercel.app` used to return Vercel's platform
`404 NOT_FOUND` for `/`, `/login` and even `/index.html`. That happens when the
project serves no build output — the monorepo build settings were wrong, not the
application.

It is fixed in the repository:

- Root `vercel.json` declares two Vercel Services and the public routing.
- `frontend/vercel.json` keeps the frontend buildable on its own.
- `backend/app/config.py` uses `/tmp/eventix.db` when `VERCEL` is set.
- `backend/app/main.py` seeds the demo catalogue on the first Vercel request.

---

## Option A — Vercel Services (current live setup)

The root `vercel.json` is:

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

Requests behave like this:

| Request | Service | Path the service sees |
| --- | --- | --- |
| `GET /` | frontend | `/` |
| `GET /bookings` | frontend | `/bookings` (SPA fallback) |
| `GET /api/events` | backend | `/api/events` |
| `POST /api/auth/login` | backend | `/api/auth/login` |

Because the browser calls the API on the same origin, no `VITE_API_URL` and no
CORS configuration is required. Pushing to `main` redeploys the project if the
GitHub integration is connected.

### Storage caveat

Vercel Functions have a read-only filesystem except `/tmp`, and `/tmp` is tied
to a function instance. The backend therefore:

- stores SQLite at `/tmp/eventix.db`
- creates the schema and admin account on startup
- seeds the 14 demo events on the first request of each instance

Reads (browse, search, login) work consistently. Writes are **not durable**:
a booking or admin edit made on one instance may be invisible to another
instance, so a cancellation can return `Booking not found`. Use Option B when
bookings and edits must be reliable.

### If the platform 404 ever returns

1. Project → **Settings → General → Root Directory** must be the repository
   root (or empty), **not** `frontend`.
2. Build settings should be left to `vercel.json` (no conflicting Build
   Command or Output Directory override in the dashboard).
3. **Deployments → Redeploy** after changing settings. A settings change alone
   does not rebuild an existing deployment.

---

## Option B — single Docker service (durable)

The included `Dockerfile` builds the React app, copies it next to FastAPI, and
FastAPI serves the SPA with a history fallback. One URL serves the whole
product, and a mounted volume keeps SQLite across restarts.

### Render (Blueprint)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Laxmikant3/eventix-event-booking_)

1. Open the deploy link and sign in with GitHub.
2. Review the `eventix` web service and set `EVENTIX_ADMIN_PASSWORD` when
   prompted.
3. Click **Apply**. Render builds the Dockerfile and generates
   `EVENTIX_JWT_SECRET`.
4. Open the service URL, e.g. `https://eventix.onrender.com`. The container
   seeds 14 events and the demo accounts on first boot.
5. Point the Vercel `/api` rewrite at this URL (or use the Render URL on its
   own — it serves the SPA too).

The blueprint defaults to the **free** plan, so no card is required. A free
instance uses SQLite on its local filesystem: consistent while it is running,
but reset on redeploy or after it spins down. For durable data:

1. Upgrade the service to `0.5c-512mb` (about **$7/month**).
2. Add a disk at `/data` (1 GB is **$0.25/month**).
3. Set `EVENTIX_DB=/data/eventix.db` and redeploy.

The commented `disk` block in `render.yaml` shows the Blueprint form of the
same change.

### Railway

1. **New Project → Deploy from GitHub repo**, pick this repository.
2. Railway detects the `Dockerfile`.
3. Add a **Volume** mounted at `/data`.
4. Variables: `EVENTIX_DB=/data/eventix.db`,
   `EVENTIX_JWT_SECRET=<long random string>`, optionally
   `EVENTIX_ADMIN_PASSWORD`.
5. Generate a public domain and open it.

### Fly.io

```powershell
fly launch --no-deploy
fly volumes create eventix_data --size 1
```

Add to `fly.toml`:

```toml
[[mounts]]
  source = "eventix_data"
  destination = "/data"

[env]
  EVENTIX_DB = "/data/eventix.db"
```

Then:

```powershell
fly secrets set EVENTIX_JWT_SECRET="<long random string>"
fly deploy
```

### Any Docker host

```powershell
docker build -t eventix .
docker run -p 8000:8000 -v eventix-data:/data `
  -e EVENTIX_JWT_SECRET="<long random string>" eventix
```

Open http://localhost:8000 — the API, docs (`/docs`) and the SPA are all there.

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
| `EVENTIX_DB` | `backend/data/eventix.db`, `/tmp/eventix.db` on Vercel | API | SQLite file path. Use `/data/eventix.db` with a mounted volume. |
| `EVENTIX_JWT_SECRET` | dev placeholder | API | JWT signing secret — always set in production. |
| `EVENTIX_ADMIN_EMAIL` | `admin@eventix.dev` | API | Seeded admin email. |
| `EVENTIX_ADMIN_PASSWORD` | `Admin@123` | API | Seeded admin password — change it in production. |
| `EVENTIX_CORS_ORIGINS` | localhost origins | API | Comma-separated allowed origins. |
| `EVENTIX_CORS_ORIGIN_REGEX` | `https://.*\.vercel\.app` | API | Regex for Vercel preview origins; set to an empty string to disable. |
| `VITE_API_URL` | `/api` | Frontend build | Full API prefix used by the browser. Not needed on Vercel Services. |
| `PORT` | `8000` | Container | Port uvicorn binds to; most hosts set this automatically. |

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
book a ticket, open **My Bookings**, and cancel it to confirm the database is
writable.
