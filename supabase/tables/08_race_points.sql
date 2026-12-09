-- 08 · race points (PostGIS)
set search_path = public, extensions;

create table if not exists public.race_points (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references public.rooms(id) on delete cascade,
  seq        int not null check (seq between 1 and 6),
  name       text not null,
  address    text,
  mapbox_id  text,
  geom       geography(Point, 4326) not null,
  created_at timestamptz not null default now(),
  unique (room_id, seq)
);

create index if not exists race_points_room_idx on public.race_points(room_id, seq);
create index if not exists race_points_geom_idx on public.race_points using gist (geom);
alter table public.race_points enable row level security;
drop policy if exists race_points_members on public.race_points;
create policy race_points_members on public.race_points
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

