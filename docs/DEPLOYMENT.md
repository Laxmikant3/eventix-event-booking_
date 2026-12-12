# Deployment guide

Eventix is a two-part app: a React SPA and a FastAPI + SQLite API. There are two
supported ways to deploy it.

| Option | Best for | What you get |
| --- | --- | --- |
| **A. Single Docker service** (recommended) | Render, Railway, Fly.io, any VPS | UI + API on one URL, persistent SQLite disk, no CORS setup |
| **B. Vercel UI + separate API** | Keeping the existing Vercel link | Vercel serves the SPA; FastAPI runs on another host |

---

## Why the current Vercel URL returns `404 NOT_FOUND`

`https://eventix-event-booking.vercel.app` returns Vercel's own 404 page for
`/`, `/login` **and** `/index.html`. That means the deployment is not shipping
any static output at all — this is a project configuration issue, not an app
crash.

Vercel needs to know that this is a monorepo with the SPA in `frontend/`.
Two configurations are included, so either project setup works:

- Repository root as **Root Directory** → `vercel.json`
- `frontend` as **Root Directory** → `frontend/vercel.json`

Both define the SPA rewrite so deep links such as `/bookings` and `/admin`
resolve to `index.html` instead of 404ing.

### Fix it in the Vercel dashboard

1. Open the project → **Settings → Build & Development Settings**.
2. Set **Root Directory** to `frontend` (leave the toggle on), or to the
   repository root. Do **not** leave it pointing at a non-existent folder.
3. If the Root Directory is `frontend`:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
4. If the Root Directory is the repository root:
   - Framework Preset: **Other**
   - Build Command: `cd frontend && npm run build`
   - Output Directory: `frontend/dist`
   - Install Command: `cd frontend && npm ci`
5. Add the API URL (see below), then **Deployments → Redeploy**.

> Pushing a commit also triggers a redeploy if the GitHub integration is
> connected. Settings changes alone do not rebuild the existing deployment —
> always redeploy after changing them.

### API URL for the Vercel build

The SPA reads `VITE_API_URL` at build time (`frontend/src/api/client.js`):

```text
VITE_API_URL = https://<your-api-host>/api
```

Set it in **Settings → Environment Variables** for Production (and Preview),
then redeploy. If it is missing, the app falls back to same-origin `/api`,
which only works when one service serves both the UI and the API.

Vite inlines this value, so a new value requires a new build — editing the
variable alone is not enough.

---

## Option A — single Docker service (recommended)

The included `Dockerfile` builds the React app, copies it next to FastAPI, and
FastAPI serves the SPA with a history fallback. Result: one URL for the whole
product and no CORS configuration.

### Render (Blueprint)

1. Push this repository to GitHub.
2. In Render: **New → Blueprint**, select the repository.
3. Render reads `render.yaml`, builds the Dockerfile, mounts a 1 GB disk at
   `/data`, and generates `EVENTIX_JWT_SECRET`.
4. Set `EVENTIX_ADMIN_PASSWORD` when prompted (and optionally
   `EVENTIX_CORS_ORIGINS`).
5. Open the service URL. The container seeds 14 events and the demo accounts on
   first boot.

`render.yaml` uses the `starter` plan because persistent disks are not
available on the free plan. To trial it for free, remove the `disk` block and
the `plan` line — the app works, but the SQLite file resets on redeploy.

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

## Option B — Vercel UI + separate API

1. Deploy the backend with Option A (Render/Railway/Fly) or any Python host.
2. Note its public URL, e.g. `https://eventix-api.onrender.com`.
3. In Vercel, set `VITE_API_URL=https://eventix-api.onrender.com/api`.
4. Redeploy. Confirm `https://<api-host>/api/health` returns
   `{"status":"ok","service":"eventix"}`.
5. On the API host, allow the Vercel origin:

```text
EVENTIX_CORS_ORIGINS=https://eventix-event-booking.vercel.app
```

`EVENTIX_CORS_ORIGIN_REGEX` already defaults to `https://.*\.vercel\.app`, so
preview deployments work without extra configuration.

On serverless platforms (including Vercel Functions) the SQLite file is
ephemeral. That is why the API belongs on a host with a disk, or would need a
migration to Postgres/Turso for true persistence.

---

## Environment variables

| Variable | Default | Used by | Purpose |
| --- | --- | --- | --- |
| `EVENTIX_DB` | `backend/data/eventix.db` | API | SQLite file path. Use `/data/eventix.db` with a mounted volume. |
| `EVENTIX_JWT_SECRET` | dev placeholder | API | JWT signing secret — always set in production. |
| `EVENTIX_ADMIN_EMAIL` | `admin@eventix.dev` | API | Seeded admin email. |
| `EVENTIX_ADMIN_PASSWORD` | `Admin@123` | API | Seeded admin password — change it in production. |
| `EVENTIX_CORS_ORIGINS` | localhost origins | API | Comma-separated allowed origins. |
| `EVENTIX_CORS_ORIGIN_REGEX` | `https://.*\.vercel\.app` | API | Regex for Vercel preview origins; set to an empty string to disable. |
| `VITE_API_URL` | `/api` | Frontend build | Full API prefix used by the browser. |
| `PORT` | `8000` | Container | Port uvicorn binds to; most hosts set this automatically. |

## Verifying a deployment

```powershell
# API health
Invoke-RestMethod https://<host>/api/health

# Events are seeded
(Invoke-RestMethod https://<host>/api/events).Count

# SPA deep link (should be 200, not 404)
(Invoke-WebRequest https://<host>/bookings -UseBasicParsing).StatusCode
```

Then sign in with `admin@eventix.dev / Admin@123` (or the password you set) and
book/cancel a ticket to confirm the database is writable.
