-- 10 · rides
set search_path = public, extensions;

create table if not exists public.rides (
  id            uuid primary key default gen_random_uuid(),
  room_id       uuid not null references public.rooms(id) on delete cascade,
  started_at    timestamptz not null default now(),
  ended_at      timestamptz,
  status        text not null default 'active' check (status in ('active', 'ended')),
  distance_m    int not null default 0,
  duration_s    int not null default 0,
  moving_s      int not null default 0,
  stopped_s     int not null default 0,
  avg_speed_kmh numeric(5, 1),
  max_speed_kmh numeric(5, 1),
  route_geom    geography(LineString, 4326),
  summary       jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists rides_room_started_idx on public.rides(room_id, started_at desc);
create index if not exists rides_route_geom_idx   on public.rides using gist (route_geom);
alter table public.rides enable row level security;
drop policy if exists rides_members on public.rides;
create policy rides_members on public.rides
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

