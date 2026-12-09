# RideMate database

Postgres schema for RideMate: accounts, rooms, race points, rides, alerts,
SOS, notifications, community routes and raw GPS pings. Built for **Supabase**
(Postgres + PostGIS + Auth) but plain PostgreSQL works too, as long as the
`auth.users` table used by Supabase Auth exists.

## Files

```
supabase/
  migrations/
    20261208090000_0001_extensions_profiles.sql
    20261208090100_0002_rooms_race_points.sql
    20261208090200_0003_rides_events_location.sql
    20261208090300_0004_routes.sql
    20261208090400_0005_rls_policies.sql
  seed.sql
```

Run the migrations **in order**. Every file is safe to re-run where practical.

## Per-table files (when the editor limit is hit)

`supabase/tables/` splits the schema into one small file per table:

```
00_foundation.sql → 01_profiles → 02_bikes → … → 17_routes → 99_grants.sql
```

Run `00` first and `99` last; see `supabase/tables/README.md` for the full order.
Every table file enables RLS and creates its own policies.

## Paste into Supabase SQL Editor (fastest)

1. Open Supabase → **SQL Editor**.
2. Paste all of `supabase/schema.sql` and run it. It is the five migrations in
   one transaction.
3. Paste `supabase/seed.sql` and run it for the demo routes.

`schema.sql` already includes the `auth.users` trigger, helper functions, RLS
policies and grants. Do **not** run `local-auth-stub.sql` on Supabase.

## Apply with Supabase CLI

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Local stack (runs migrations + `seed.sql`):

```bash
supabase start
supabase db reset
```

## Apply with psql

```bash
export DATABASE_URL='postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres'
for f in supabase/migrations/*.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
done
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed.sql
```

> `0001` references `auth.users` and installs a trigger on it. That table is
> created by Supabase Auth. On a bare PostgreSQL instance, create an `auth`
> schema + `auth.users` stub first, or apply only on Supabase.

## What is included

| Area | Tables |
|---|---|
| Rider | `profiles`, `bikes`, `emergency_contacts`, `user_settings` |
| Room | `rooms`, `room_members`, `room_settings`, `race_points`, `room_invites` |
| Ride | `rides`, `ride_participants`, `ride_events`, `sos_events` |
| Comms | `notifications`, `push_tokens` |
| Tracking | `location_pings` (raw, 90-day retention) |
| Explore | `routes` |

- `profiles.username` is `citext`, unique, 3–24 chars.
- New auth users get a profile + default settings via `handle_new_user`.
- New rooms add their owner + default settings via `handle_new_room`.
- `join_room_by_code(text)` joins the caller by invite code and enforces capacity.
- RLS is enabled on every table; helpers `is_room_member`, `is_room_owner`,
  `is_ride_member` are `security definer` to avoid policy recursion.
- `location_pings` is a plain table for the MVP. Partition it (or move to
  Timescale) when write volume grows, and keep a 90-day retention job.

## Backend environment

Keep these server-side (never in the mobile client):

```
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
```

## Login with username

Supabase Auth uses email. `profiles.username` is the public alias. The backend
`POST /auth/login` resolves username → email, then calls Supabase
`signInWithPassword` and returns the JWT. Google sign-in uses Supabase OAuth.
Collect a real email at registration so password reset works.

## Next steps

1. FastAPI endpoints: auth, `/me`, rooms, race points, rides, summary.
2. Move LiveKit token issuing into FastAPI (`POST /voice/token`).
3. Add Redis + WebSocket for live positions and the alert worker.
4. Add a retention job for `location_pings` and a nightly summary worker.
