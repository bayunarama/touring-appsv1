-- 12 · ride / alert events
set search_path = public, extensions;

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
alter table public.ride_events enable row level security;
drop policy if exists ride_events_select on public.ride_events;
create policy ride_events_select on public.ride_events
  for select to authenticated
  using (public.is_ride_member(ride_id));

