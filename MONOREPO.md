# RideMate Monorepo

```
apps/
  web/          React 19 + TypeScript + Vite
  backend/      Python 3.12 + FastAPI
supabase/       Postgres migrations, RLS, RPC, seed
mockup/         original HTML prototype (design reference)
design/         design system tokens (ridetogether)
brief/          product specification
sprint/         sprint planning
push-server/    Web Push VAPID server
```

## Frontend

```bash
npm install
npm run dev:web          # http://localhost:5173
npm run build:web
```

Env: `apps/web/.env` (see `.env.example`)

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_MAPBOX_TOKEN=...
VITE_API_URL=http://localhost:8000
VITE_VAPID_PUBLIC_KEY=...
```

## Backend

```bash
cd apps/backend
python3.12 -m venv .venv
.venv/bin/pip install -e .
.venv/bin/uvicorn app.main:app --reload --port 8000
```

Env: `apps/backend/.env` (see `.env.example`).

The API is a thin FastAPI layer over Supabase REST + RLS, so no service-role
key or direct database password is needed for normal requests. It also signs
LiveKit room tokens and sends Web Push.

## Database

```bash
# one-paste
supabase/schema.sql
supabase/seed.sql
```

Or apply `supabase/migrations/*.sql` in order. `supabase/tables/` has per-table
files and the extra RPC file `18_room_rpc.sql`.

## Screens (React)

`/welcome` splash, `/auth` (login/register), `/onboarding`, `/permissions`,
`/` home, `/groups`, `/explore`, `/history`, `/profile`, `/settings`,
`/create`, `/join`, `/lobby/:roomId`, `/map/:roomId`, `/summary/:rideId`.

Web Push registers `public/sw.js` from Settings and subscribes with the VAPID
public key. Live location uses Supabase Realtime Broadcast on `ride:<code>`.

## Auth flow

- Supabase Auth owns credentials and sessions.
- Frontend signs in with Supabase and forwards the access token to FastAPI.
- SQL RPCs (`create_room`, `join_room_by_code`, `room_details`) run with the
  caller's JWT, so RLS still applies.
- Live location uses Supabase Realtime Broadcast on `ride:<room code>`.
