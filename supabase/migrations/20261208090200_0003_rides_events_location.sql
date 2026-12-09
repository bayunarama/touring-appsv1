-- RideMate · 0003 — rides, events, SOS, notifications, location pings
set search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- rides
-- ---------------------------------------------------------------------------
create table if not exists public.rides (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references public.rooms(id) on delete cascade,
  started_at     timestamptz not null default now(),
  ended_at       timestamptz,
  status         text not null default 'active' check (status in ('active', 'ended')),
  distance_m     int not null default 0,
  duration_s     int not null default 0,
  moving_s       int not null default 0,
  stopped_s      int not null default 0,
  avg_speed_kmh  numeric(5, 1),
  max_speed_kmh  numeric(5, 1),
  route_geom     geography(LineString, 4326),
  summary        jsonb,
  created_at     timestamptz not null default now()
);

create index if not exists rides_room_started_idx on public.rides(room_id, started_at desc);
create index if not exists rides_route_geom_idx   on public.rides using gist (route_geom);

-- ---------------------------------------------------------------------------
-- per-rider ride stats
-- ---------------------------------------------------------------------------
create table if not exists public.ride_participants (
  ride_id    uuid not null references public.rides(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  distance_m int not null default 0,
  moving_s   int not null default 0,
  joined_at  timestamptz not null default now(),
  left_at    timestamptz,
  primary key (ride_id, user_id)
);

create index if not exists ride_participants_user_idx on public.ride_participants(user_id);

-- ---------------------------------------------------------------------------
-- alert / tracking events
-- ---------------------------------------------------------------------------
create table if not exists public.ride_events (
  id          uuid primary key default gen_random_uuid(),
  ride_id     uuid not null references public.rides(id) on delete cascade,
  user_id     uuid references public.profiles(id) on delete set null,
  type        text not null check (type in ('separated', 'recovered', 'gps_weak', 'alert', 'info')),
  severity    text not null default 'info' check (severity in ('info', 'warn', 'critical')),
  geom        geography(Point, 4326),
  distance_m  int,
  occurred_at timestamptz not null default now(),
  resolved_at timestamptz,
  meta        jsonb not null default '{}'::jsonb
);

create index if not exists ride_events_ride_idx on public.ride_events(ride_id, occurred_at desc);
create index if not exists ride_events_geom_idx on public.ride_events using gist (geom);

-- ---------------------------------------------------------------------------
-- SOS
-- ---------------------------------------------------------------------------
create table if not exists public.sos_events (
  id         uuid primary key default gen_random_uuid(),
  ride_id    uuid references public.rides(id) on delete cascade,
  user_id    uuid references public.profiles(id) on delete set null,
  geom       geography(Point, 4326) not null,
  accuracy_m real,
  status     text not null default 'sent' check (status in ('sent', 'acknowledged', 'cancelled')),
  notified   jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists sos_events_ride_idx on public.sos_events(ride_id, created_at desc);

-- ---------------------------------------------------------------------------
-- in-app notifications + push tokens
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  type       text not null,
  title      text,
  body       text,
  payload    jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create table if not exists public.push_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  platform   text not null check (platform in ('ios', 'android', 'web')),
  token      text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, token)
);

create index if not exists push_tokens_user_idx on public.push_tokens(user_id);

-- ---------------------------------------------------------------------------
-- raw GPS pings
-- Plain table for the MVP. When volume grows, convert to a partitioned table
-- (daily/monthly) or a Timescale hypertable and keep a 90-day retention job.
-- ---------------------------------------------------------------------------
create table if not exists public.location_pings (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  ride_id    uuid references public.rides(id) on delete cascade,
  ts         timestamptz not null default now(),
  geom       geography(Point, 4326) not null,
  accuracy_m real,
  speed_mps  real,
  heading    real,
  battery    smallint check (battery between 0 and 100),
  source     text not null default 'gps'
);

create index if not exists location_pings_user_ts_idx on public.location_pings(user_id, ts desc);
create index if not exists location_pings_ride_ts_idx on public.location_pings(ride_id, ts desc);
create index if not exists location_pings_geom_idx   on public.location_pings using gist (geom);

comment on table public.location_pings is
  'Raw GPS pings. Retain 90 days; summaries live in rides. Partition or move to Timescale when write volume grows.';
