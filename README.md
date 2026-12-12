# Eventix — Event Ticket Booking System

A full-stack event ticket booking platform with a **Netflix-style dark interface** — same cinematic hero, horizontally scrolling rows and hover-expanding posters, but the signature red has been replaced with **orange (`#ff7a18`)**.

![Eventix home](docs/screenshots/01-home.png)

**Live demo:** https://eventix-event-booking.vercel.app — the SPA and FastAPI run together as Vercel Services, backed by a Neon Postgres database provisioned through the Vercel Marketplace. Bookings, cancellations and admin edits persist across deployments.

Built for the Incubyte TDD Kata: React + Tailwind frontend, FastAPI backend with PostgreSQL in production (SQLite for local development and tests), JWT auth, business-rule enforcement and a 25-test automated suite.

---

## Table of contents

- [What's inside](#whats-inside)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [Demo accounts](#demo-accounts)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Testing](#testing)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Design notes](#design-notes)
- [My AI Usage](#my-ai-usage)
- [TDD & commit narrative](#tdd--commit-narrative)

---

## What's inside

### Attendee experience

- **Netflix-style browse page** — featured event hero, ranked "Trending now" row, and category rows for concerts, sports, conferences and theatre.
- **Search & filters** — free-text search plus category, venue, date range and price range filters.
- **Event detail + booking modal** — synopsis, venue, pricing, live seat counts and a ticket stepper with running total.
- **Authentication** — register / login with JWT sessions stored in `localStorage`.
- **My Bookings** — confirmed/cancelled tabs, totals, and inline cancellation with a confirmation step.
- **Responsive** — mobile nav, single-column hero, touch-scrolling rows and a compact grid.

### Admin experience

- **Admin Studio** — catalogue stats, filterable event table and full CRUD.
- **Create / edit events** — code, name, category, venue, start date-time, price, seats, poster URL and description.
- **Add seats** — top up an event's inventory from the table.
- **Delete events** — guarded against deleting events that still have active bookings.

### Backend

- REST API with JWT-protected routes and role-based admin checks.
- PostgreSQL in production (Neon, provisioned through the Vercel Marketplace) and SQLite for local development and tests, behind one small data-access layer.
- Foreign keys, uniqueness constraints and CHECK constraints enforced by the database.
- Server-side enforcement of every booking business rule.
- Password hashing with PBKDF2-SHA256 (200,000 iterations, per-password salt).

---

## Screenshots

| Browse | Trending row |
| --- | --- |
| ![Browse](docs/screenshots/01-home.png) | ![Trending](docs/screenshots/02-trending-row.png) |

| Event modal | Search & filters |
| --- | --- |
| ![Event modal](docs/screenshots/03-event-modal.png) | ![Search](docs/screenshots/04-search.png) |

| Sign in | My Bookings |
| --- | --- |
| ![Login](docs/screenshots/05-login.png) | ![Bookings](docs/screenshots/06-my-bookings.png) |

| Admin Studio | Mobile |
| --- | --- |
| ![Admin](docs/screenshots/07-admin.png) | ![Mobile](docs/screenshots/08-mobile-home.png) |

---

## Tech stack

**Frontend**
- React 19 + Vite 8
- Tailwind CSS 4 (CSS-first `@theme` configuration)
- React Router 7
- Lucide icons
- Custom CSS animations, Netflix-style masks and category gradients

**Backend**
- Python 3.11+ / FastAPI
- PostgreSQL (Neon) in production, SQLite for local development and tests
- PyJWT (HS256)
- PBKDF2-SHA256 password hashing
- pytest + HTTPX/TestClient

**Tooling**
- oxlint for the frontend
- pytest for the backend

---

## Run it locally

### Prerequisites

- Python 3.11 or newer
- Node.js 18 or newer
- npm

### 1. Backend

From the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt

cd backend
python -m app.seed
uvicorn app.main:app --reload --port 8000
```

- API: http://127.0.0.1:8000
- Interactive docs: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

`python -m app.seed` creates the admin account, a demo attendee and 14 future events. Re-run it with `python -m app.seed --force` to reset the catalogue.

On macOS/Linux, activate the virtualenv with `source .venv/bin/activate` instead.

### 2. Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to `http://127.0.0.1:8000`, so both services must be running.

### Production build

```powershell
cd frontend
npm run build
npm run preview
```

### Environment variables (optional)

| Variable | Default | Purpose |
| --- | --- | --- |
| `EVENTIX_DATABASE_URL` | — | Postgres URL for local development against Postgres (takes priority over `EVENTIX_DB`) |
| `DATABASE_URL` | — | Postgres URL injected automatically by the Vercel Neon integration |
| `EVENTIX_DB` | `backend/data/eventix.db` | SQLite file path when no Postgres URL is configured |
| `EVENTIX_AUTO_SEED` | `1` | Seed the demo catalogue on startup when the database is empty (`0` disables) |
| `EVENTIX_JWT_SECRET` | dev placeholder | JWT signing secret — set this in production |
| `EVENTIX_ADMIN_EMAIL` | `admin@eventix.dev` | Seeded admin email |
| `EVENTIX_ADMIN_PASSWORD` | `Admin@123` | Seeded admin password |
| `EVENTIX_CORS_ORIGINS` | localhost origins | Comma-separated browser origins allowed to call the API |
| `EVENTIX_CORS_ORIGIN_REGEX` | `https://.*\.vercel\.app` | Allow Vercel preview origins |
| `VITE_API_URL` | `/api` | Frontend build-time API prefix (set in production) |

Example:

```powershell
$env:EVENTIX_JWT_SECRET = "a-long-random-secret"
$env:EVENTIX_ADMIN_PASSWORD = "ChangeMe123!"
cd backend
python -m app.seed --force
uvicorn app.main:app --reload
```

---

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@eventix.dev` | `Admin@123` |
| Attendee | `demo@eventix.dev` | `Demo@123` |

The login page includes one-click buttons that fill these credentials. New registrations are always created with the `user` role.

---

## API reference

All request and response bodies are JSON. Protected routes expect `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register with `name`, `email`, `password` |
| `POST` | `/api/auth/login` | Public | Log in, returns `access_token` + `user` |
| `GET` | `/api/auth/me` | Protected | Current user profile |

### Events

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | Upcoming events (`?include_past=true` for all) |
| `GET` | `/api/events/search` | Public | Search by `q`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price` |
| `GET` | `/api/events/{id}` | Public | Single event |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/{id}` | Admin | Update an event |
| `DELETE` | `/api/events/{id}` | Admin | Delete an event (blocked if active bookings exist) |
| `POST` | `/api/events/{id}/add-seats` | Admin | Add `{ "seats": 50 }` |
| `POST` | `/api/events/{id}/book` | Protected | Book `{ "tickets": 2 }` |

### Bookings

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/bookings/me` | Protected | Current user's bookings with event details |
| `POST` | `/api/bookings/{id}/cancel` | Protected | Cancel own booking before the event starts |

### Error shape

FastAPI's standard error envelope is used throughout:

```json
{ "detail": "Event code 'NX-2049' is already in use. Event codes must be unique." }
```

Validation failures return `422` and a list of field-level messages, which the frontend flattens into a readable toast.

---

## Business rules

| Rule | Where it lives |
| --- | --- |
| Event codes are unique (case-insensitive) | Unique index on `lower(code)` + service-level check |
| Tickets must be a whole number ≥ 1 | Pydantic `Field(ge=1)` + service validation |
| Tickets cannot exceed available seats | Conditional `UPDATE ... WHERE seats_available >= ?` |
| Seats never change on a rejected booking | Validation happens before the decrement, inside one transaction |
| Past events cannot be booked | Server compares UTC `starts_at` with the current time |
| Booking stores price at booking time | `total_price = event.price * tickets` persisted on the booking row |
| Cancellation is owner-only | `booking.user_id` compared with the JWT user |
| Cancellation is blocked after start | Event start checked before status change |
| A booking cannot be cancelled twice | Status check + `can_cancel` flag |
| Cancelling returns seats | Seats incremented in the same transaction |
| Deleting an event with active bookings is blocked | Service-level `409` response |

The UI mirrors these rules: sold-out and past events show disabled booking buttons, and the Cancel action only appears on bookings that can still be cancelled.

---

## Testing

Backend tests are written against the acceptance criteria and run on a temporary SQLite database per test.

```powershell
cd backend
..\.venv\Scripts\python -m pytest -v
```

Current result — **25 passed**:

```text
tests\test_auth.py ......                                                [ 24%]
tests\test_bookings.py ..........                                        [ 64%]
tests\test_events.py .........                                           [100%]
====================== 25 passed, 932 warnings in 7.60s =======================
```

The full captured run is in [`docs/test-report.txt`](docs/test-report.txt).

Coverage highlights:

- Registration, duplicate email (case-insensitive), short password, login success/failure, invalid/expired token, `/me`.
- Admin-only event creation; 401/403 checks; unique code on create and update; update validation.
- Upcoming-only listing; past-event inclusion flag.
- Search by text, venue, category, date range, min/max price.
- Add seats, delete event, delete-with-active-bookings guard.
- Booking success, seat decrement, price snapshot, invalid/fractional ticket counts, sold out, past events.
- My-bookings isolation between users.
- Cancellation returns seats, cannot cancel twice, owner-only, blocked after event start.

### Manual smoke test

1. Open http://localhost:5173 while signed out.
2. Click **Book Tickets** → you are sent to sign in (the modal explains why).
3. Sign in with the demo attendee → open an event → book 2 tickets.
4. Visit **My Bookings** → cancel the booking → the event's seat count goes back up.
5. Sign in as admin → **Admin Studio** → create an event, add seats, edit it, then delete it.

---

## Deployment

Full details are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

### Live on Vercel (services + Neon Postgres)

The deployed app runs both halves as [Vercel Services](https://vercel.com/docs/services):

- `frontend/` is built with Vite and serves every non-API route with SPA fallback.
- `backend/` runs `app.main:app` on the Python runtime for `/api/*`.

The root `vercel.json` declares the services and routes `/api/(.*)` to FastAPI
and everything else to the SPA. Pushes to `main` deploy automatically, and the
browser calls the API on the same origin, so no `VITE_API_URL` or CORS setup is
needed.

Persistence comes from **Neon Postgres**, installed from the Vercel Marketplace
and connected to the project. The integration injects `DATABASE_URL` (plus
`POSTGRES_URL` and friends) into Production and Preview, and the backend uses it
automatically — no code change is required to switch from SQLite to Postgres.
Tables, indexes and the seeded catalogue are created on first request, and
every write survives redeploys.

To connect a database on a fresh Vercel project:

1. Open **Project → Storage → Integrations → Create Database** and choose
   **Neon**.
2. Pick the free plan and a region close to your functions (e.g. `iad1`).
3. When provisioning finishes, connect the database to the project and tick
   Production + Preview.
4. Redeploy so the function picks up `DATABASE_URL`.

Neon's free tier includes 0.5 GB of storage and does not require a card.

### Local Postgres (optional)

```powershell
$env:EVENTIX_DATABASE_URL = "postgresql://user:password@host:5432/eventix?sslmode=require"
cd backend
python -m app.seed
uvicorn app.main:app --reload
```

Without `EVENTIX_DATABASE_URL` / `DATABASE_URL` the API keeps using SQLite at
`backend/data/eventix.db`, which is what the test suite uses.

### Durable: one Docker service anywhere

The included `Dockerfile` builds the SPA and serves it from FastAPI, so the UI
and API share one origin and a mounted volume keeps SQLite persistent. Set
`DATABASE_URL` instead to use Postgres.

```powershell
docker build -t eventix .
docker run -p 8000:8000 -v eventix-data:/data `
  -e EVENTIX_JWT_SECRET="a-long-random-secret" eventix
```

Open http://localhost:8000 — the app, `/api` and `/docs` are all served there.
Railway, Fly.io and any container host work the same way (mount a volume at
`/data` and set `EVENTIX_DB=/data/eventix.db`).

### Split deployment (optional)

`frontend/vercel.json` keeps the frontend deployable on its own with the Vite
preset and SPA rewrites. Point it at an API on another host with
`VITE_API_URL=https://<api-host>/api`, and allow the Vercel origin on the API
with `EVENTIX_CORS_ORIGINS`.

---

## Project structure

```text
.
├── backend
│   ├── app
│   │   ├── auth_deps.py        # current-user / admin dependencies
│   │   ├── config.py           # env-driven settings (Postgres URL / SQLite path)
│   │   ├── db.py               # schema, connections, admin bootstrap
│   │   ├── dependencies.py     # DB dependency + startup setup
│   │   ├── main.py             # FastAPI app + CORS + routes
│   │   ├── schemas.py          # Pydantic request models
│   │   ├── seed.py             # demo catalogue
│   │   ├── security.py         # PBKDF2 hashing + JWT
│   │   ├── routers/            # auth, events, bookings
│   │   └── services/           # auth, event and booking business logic
│   ├── tests/                  # pytest suite
│   ├── requirements.txt
│   └── pytest.ini
├── frontend
│   ├── src
│   │   ├── api/client.js       # fetch wrapper + token handling
│   │   ├── components/         # Navbar, Hero, rows, cards, modals...
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── pages/              # Browse, Search, Bookings, Admin, auth
│   │   ├── utils/format.js     # currency, dates, category themes
│   │   ├── App.jsx             # routes + providers
│   │   └── index.css           # Tailwind theme + Netflix masks
│   ├── vite.config.js          # Tailwind plugin + /api proxy
│   ├── vercel.json             # SPA rewrites when root = frontend
│   └── package.json
├── docs
│   ├── DEPLOYMENT.md           # hosting, Vercel settings, env vars
│   ├── screenshots/
│   └── test-report.txt
├── Dockerfile                  # single-service UI + API image
├── vercel.json                 # Vercel Services + routing
└── README.md
```

---

## Design notes

### The orange-Netflix theme

The visual language is deliberately familiar: a dark theatre-like canvas, a cinematic hero, a transparent-to-solid navigation bar, and rows of landscape posters that grow on hover.

The red is gone. The accent is a warm orange system:

| Token | Value | Used for |
| --- | --- | --- |
| `--color-brand` | `#ff7a18` | CTAs, active nav, badges, focus rings |
| `--color-brand-bright` | `#ff9a3d` | Hover states, highlights |
| `--color-brand-deep` | `#e05d00` | Avatar gradient, depth |
| `--color-ink` | `#0b0b0f` | Page background |
| `--color-ink-raised` | `#18181f` | Cards, inputs, panels |

Category accents (magenta, teal, blue, amber) provide variety without reintroducing Netflix red. Red is reserved only for destructive actions (delete/cancel error states) so danger stays legible.

### Interaction details

- Hovering a poster reveals its price and a Book pill, scales the card and raises it above neighbours.
- The hero fades into the first row so the page reads as one continuous surface.
- Booking confirmation becomes a success panel inside the modal, with a link straight to **My Bookings**.
- Toasts report success and API errors without blocking the flow.
- `prefers-reduced-motion` disables the larger animations.

### Accessibility & resilience

- Buttons and links are keyboard reachable; modals close on `Escape` and lock background scroll.
- Images fall back to a category gradient poster if the remote URL fails, so the UI still looks intentional offline.
- API failures render a retry screen instead of a blank page.
- Every destructive action (cancel, delete) has a confirmation step.

---

## My AI Usage

### Tools used

- **OpenCode** desktop agent, running **DeepSeek V4.1 Flash Free**, for architecture, implementation and verification.
- The built-in browser/Chrome tooling for visual checks and screenshots.

### How I used it

- Asked OpenCode to scaffold the FastAPI project and encode the kata's business rules as pytest tests before implementation.
- Used it to generate the React component structure (Navbar, Hero, EventRow, EventCard, BookingModal, Admin Studio) and the Tailwind theme replacing Netflix red with orange.
- Iterated on the UI with real screenshots: hero composition, ranked rows, hover states, booking modal, mobile layout.
- Used the agent to run the test suite, fix lint issues and capture the README screenshots.
- All AI-generated code was reviewed and exercised against the running app; business rules were verified through the pytest suite and manual flows (book → cancel → seat return).

### Reflection

AI compressed the mechanical parts of the build — boilerplate, repetitive CRUD screens, SQL wiring and test scaffolding — which left more time for the product decisions that matter: the orange palette, the cinematic hierarchy, the booking flow and the edge cases around seats and cancellations. The most valuable habit was keeping verification human-directed: tests and screenshots were used as evidence, not assumptions. The full session transcript can be exported from OpenCode into the `prompts/` folder alongside this repository, as required by the assessment.

---

## TDD & commit narrative

The backend suite was written around the acceptance criteria first:

1. **Auth** — registration, duplicate email, login, token guard.
2. **Events** — admin authorization, unique codes, search filters, upcoming-only listing, seat top-ups, deletion guards.
3. **Bookings** — seat decrement, price snapshot, invalid counts, sold-out/past events, ownership, cancellation idempotency and seat restoration.

Implementation followed until `pytest` went green, then the React client was built against the live API. The captured test report lives in [`docs/test-report.txt`](docs/test-report.txt).

When committing this work, use a co-author trailer for the AI session, for example:

```text
Co-authored-by: OpenCode <opencode@users.noreply.github.com>
```
