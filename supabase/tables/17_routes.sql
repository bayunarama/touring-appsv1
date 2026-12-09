-- 17 · community routes
set search_path = public, extensions;

create table if not exists public.routes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  region      text,
  distance_m  int check (distance_m is null or distance_m >= 0),
  elevation_m int check (elevation_m is null or elevation_m >= 0),
  popularity  int not null default 0,
  one_way     boolean not null default false,
  geom        geography(LineString, 4326) not null,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists routes_name_trgm_idx on public.routes using gin ((name) gin_trgm_ops);
create index if not exists routes_region_idx    on public.routes(region);
create index if not exists routes_geom_idx      on public.routes using gist (geom);
alter table public.routes enable row level security;
drop policy if exists routes_select on public.routes;
create policy routes_select on public.routes
  for select to anon, authenticated using (true);

