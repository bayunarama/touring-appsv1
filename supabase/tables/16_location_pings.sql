-- 16 · raw GPS pings (plain table for MVP)
set search_path = public, extensions;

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

alter table public.location_pings enable row level security;
drop policy if exists location_pings_select on public.location_pings;
create policy location_pings_select on public.location_pings
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists location_pings_insert on public.location_pings;
create policy location_pings_insert on public.location_pings
  for insert to authenticated
  with check (user_id = auth.uid());

