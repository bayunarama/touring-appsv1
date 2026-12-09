-- ============================================================================
-- RideMate — complete Supabase schema
-- Paste this entire file into Supabase → SQL Editor, then run supabase/seed.sql.
-- Requires the Supabase auth schema (auth.users / auth.uid()).
-- Safe to re-run: tables/indexes/triggers/policies use IF NOT EXISTS or DROP IF EXISTS.
-- ============================================================================

begin;

-- ============================================================================
-- 20261208090000_0001_extensions_profiles.sql
-- ============================================================================
-- RideMate · 0001 — extensions, profiles, rider setup
-- Target: Supabase Postgres (uses auth.users) with PostGIS.
-- Run the files in order; every statement is idempotent where practical.

set search_path = public, extensions;

create schema if not exists extensions;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext   with schema extensions;
create extension if not exists pg_trgm  with schema extensions;
create extension if not exists postgis  with schema extensions;

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    citext not null unique,
  name        text not null default '',
  avatar_url  text,
  city        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_username_format check (
    char_length(username) between 3 and 24
    and (username::text) !~ '[^a-zA-Z0-9._]'
  )
);

create index if not exists profiles_username_trgm_idx
  on public.profiles using gin ((username::text) gin_trgm_ops);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- bikes
-- ---------------------------------------------------------------------------
create table if not exists public.bikes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  model       text not null,
  year        int,
  odometer_km int,
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists bikes_user_idx on public.bikes(user_id);

-- ---------------------------------------------------------------------------
-- emergency contacts
-- ---------------------------------------------------------------------------
create table if not exists public.emergency_contacts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  name       text not null,
  phone      text not null,
  relation   text,
  created_at timestamptz not null default now()
);

create index if not exists emergency_contacts_user_idx on public.emergency_contacts(user_id);

-- ---------------------------------------------------------------------------
-- per-user settings (defaults mirror the prototype)
-- ---------------------------------------------------------------------------
create table if not exists public.user_settings (
  user_id              uuid primary key references public.profiles(id) on delete cascade,
  alert_distance_m     int not null default 2000 check (alert_distance_m between 200 and 10000),
  alert_delay_s        int not null default 60   check (alert_delay_s between 10 and 600),
  notify_sound         boolean not null default true,
  notify_vibrate       boolean not null default true,
  notify_banner        boolean not null default true,
  share_location       boolean not null default true,
  save_history         boolean not null default true,
  voice_autojoin       boolean not null default true,
  noise_suppression    boolean not null default true,
  updated_at           timestamptz not null default now()
);

drop trigger if exists user_settings_set_updated_at on public.user_settings;
create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- new auth user -> profile + settings
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  base citext;
  candidate citext;
begin
  base := coalesce(
    nullif(new.raw_user_meta_data->>'username', ''),
    split_part(coalesce(new.email, 'rider'), '@', 1)
  );
  base := lower(regexp_replace(base::text, '[^a-zA-Z0-9._]', '', 'g'));
  base := left(base::text, 18);
  if length(base) < 3 then
    base := 'rider-' || substr(new.id::text, 1, 8);
  end if;

  candidate := base;
  if exists (select 1 from public.profiles where username = candidate) then
    candidate := base || '-' || substr(new.id::text, 1, 4);
  end if;

  insert into public.profiles (id, username, name, avatar_url)
  values (
    new.id,
    candidate,
    coalesce(new.raw_user_meta_data->>'name', candidate::text),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- backfill profiles for users created before this migration
insert into public.profiles (id, username, name)
select
  u.id,
  left(lower(regexp_replace(
    coalesce(nullif(u.raw_user_meta_data->>'username', ''), split_part(coalesce(u.email, 'rider'), '@', 1)),
    '[^a-zA-Z0-9._]', '', 'g'
  )), 18) || '-' || substr(u.id::text, 1, 4),
  coalesce(u.raw_user_meta_data->>'name', 'Rider')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict do nothing;

insert into public.user_settings (user_id)
select p.id from public.profiles p
where not exists (select 1 from public.user_settings s where s.user_id = p.id)
on conflict do nothing;

-- ============================================================================
-- 20261208090100_0002_rooms_race_points.sql
-- ============================================================================
-- RideMate · 0002 — rooms, members, race points, invites
set search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- 6-character invite code (no ambiguous 0/O/1/I)
-- ---------------------------------------------------------------------------
create or replace function public.generate_room_code()
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text;
  i int;
begin
  loop
    result := '';
    for i in 1..6 loop
      result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.rooms where code = result);
  end loop;
  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- rooms
-- ---------------------------------------------------------------------------
create table if not exists public.rooms (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique default public.generate_room_code(),
  name        text not null,
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  visibility  text not null default 'private' check (visibility in ('private', 'community')),
  max_members int not null default 8 check (max_members between 2 and 20),
  status      text not null default 'waiting' check (status in ('waiting', 'active', 'ended')),
  created_at  timestamptz not null default now(),
  started_at  timestamptz,
  ended_at    timestamptz,
  constraint rooms_code_format check (char_length(code) = 6 and code !~ '[^A-Z0-9]')
);

create index if not exists rooms_owner_idx  on public.rooms(owner_id);
create index if not exists rooms_status_idx on public.rooms(status);

-- ---------------------------------------------------------------------------
-- members (equal roles, no leader/sweep)
-- ---------------------------------------------------------------------------
create table if not exists public.room_members (
  room_id     uuid not null references public.rooms(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  joined_at   timestamptz not null default now(),
  left_at     timestamptz,
  ready_state text not null default 'ready' check (ready_state in ('ready', 'weak', 'not_ready')),
  primary key (room_id, user_id)
);

create index if not exists room_members_user_idx on public.room_members(user_id);

-- ---------------------------------------------------------------------------
-- per-room alert settings
-- ---------------------------------------------------------------------------
create table if not exists public.room_settings (
  room_id          uuid primary key references public.rooms(id) on delete cascade,
  alert_distance_m int not null default 2000 check (alert_distance_m between 200 and 10000),
  alert_delay_s    int not null default 60   check (alert_delay_s between 10 and 600),
  alert_recipients text not null default 'all',
  updated_at       timestamptz not null default now()
);

drop trigger if exists room_settings_set_updated_at on public.room_settings;
create trigger room_settings_set_updated_at
  before update on public.room_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- ordered race points (PostGIS)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- invites
-- ---------------------------------------------------------------------------
create table if not exists public.room_invites (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references public.rooms(id) on delete cascade,
  code        text not null unique default public.generate_room_code(),
  created_by  uuid references public.profiles(id) on delete set null,
  expires_at  timestamptz,
  accepted_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  created_at  timestamptz not null default now(),
  constraint room_invites_code_format check (char_length(code) = 6 and code !~ '[^A-Z0-9]')
);

create index if not exists room_invites_room_idx on public.room_invites(room_id);

-- regenerate after room_invites exists so invite codes never collide either
create or replace function public.generate_room_code()
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text;
  i int;
begin
  loop
    result := '';
    for i in 1..6 loop
      result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.rooms where code = result)
          and not exists (select 1 from public.room_invites where code = result);
  end loop;
  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- a new room gets its owner + default settings
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_room()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.room_members (room_id, user_id)
  values (new.id, new.owner_id)
  on conflict do nothing;

  insert into public.room_settings (room_id)
  values (new.id)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists rooms_after_insert on public.rooms;
create trigger rooms_after_insert
  after insert on public.rooms
  for each row execute function public.handle_new_room();

-- ---------------------------------------------------------------------------
-- join by code (private rooms never expose a direct member insert)
-- ---------------------------------------------------------------------------
create or replace function public.join_room_by_code(p_code text)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.rooms;
  active_count int;
begin
  select * into r
  from public.rooms
  where code = upper(trim(p_code)) and status <> 'ended';

  if not found then
    raise exception 'room not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.room_members
    where room_id = r.id and user_id = auth.uid()
  ) then
    select count(*) into active_count
    from public.room_members
    where room_id = r.id and left_at is null;

    if active_count >= r.max_members then
      raise exception 'room full' using errcode = 'P0003';
    end if;
  end if;

  insert into public.room_members (room_id, user_id)
  values (r.id, auth.uid())
  on conflict (room_id, user_id) do update set left_at = null;

  return r;
end;
$$;

grant execute on function public.join_room_by_code(text) to authenticated;

-- ============================================================================
-- 20261208090200_0003_rides_events_location.sql
-- ============================================================================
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

-- ============================================================================
-- 20261208090300_0004_routes.sql
-- ============================================================================
-- RideMate · 0004 — community routes (Explore)
set search_path = public, extensions;

create table if not exists public.routes (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  region       text,
  distance_m   int check (distance_m is null or distance_m >= 0),
  elevation_m  int check (elevation_m is null or elevation_m >= 0),
  popularity   int not null default 0,
  one_way      boolean not null default false,
  geom         geography(LineString, 4326) not null,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

create index if not exists routes_name_trgm_idx on public.routes using gin ((name) gin_trgm_ops);
create index if not exists routes_region_idx    on public.routes(region);
create index if not exists routes_geom_idx      on public.routes using gist (geom);

-- ============================================================================
-- 20261208090400_0005_rls_policies.sql
-- ============================================================================
-- RideMate · 0005 — row level security + grants
set search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- membership helpers (security definer avoids recursive RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_room_member(p_room uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.room_members m
    where m.room_id = p_room
      and m.user_id = auth.uid()
      and m.left_at is null
  );
$$;

create or replace function public.is_room_owner(p_room uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.rooms r
    where r.id = p_room and r.owner_id = auth.uid()
  );
$$;

create or replace function public.is_ride_member(p_ride uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.rides r
    join public.room_members m on m.room_id = r.room_id
    where r.id = p_ride
      and m.user_id = auth.uid()
      and m.left_at is null
  );
$$;

-- ---------------------------------------------------------------------------
-- enable RLS
-- ---------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.bikes             enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.user_settings     enable row level security;
alter table public.rooms             enable row level security;
alter table public.room_members      enable row level security;
alter table public.room_settings     enable row level security;
alter table public.race_points       enable row level security;
alter table public.room_invites      enable row level security;
alter table public.rides             enable row level security;
alter table public.ride_participants enable row level security;
alter table public.ride_events       enable row level security;
alter table public.sos_events        enable row level security;
alter table public.notifications     enable row level security;
alter table public.push_tokens       enable row level security;
alter table public.location_pings    enable row level security;
alter table public.routes            enable row level security;

-- ---------------------------------------------------------------------------
-- profiles: readable by signed-in riders, editable only by owner
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- private rider data
-- ---------------------------------------------------------------------------
drop policy if exists bikes_own on public.bikes;
create policy bikes_own on public.bikes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists emergency_contacts_own on public.emergency_contacts;
create policy emergency_contacts_own on public.emergency_contacts
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists user_settings_own on public.user_settings;
create policy user_settings_own on public.user_settings
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists push_tokens_own on public.push_tokens;
create policy push_tokens_own on public.push_tokens
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- rooms
-- ---------------------------------------------------------------------------
drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms
  for select to authenticated
  using (owner_id = auth.uid() or visibility = 'community' or public.is_room_member(id));

drop policy if exists rooms_insert on public.rooms;
create policy rooms_insert on public.rooms
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists rooms_update on public.rooms;
create policy rooms_update on public.rooms
  for update to authenticated
  using (public.is_room_member(id))
  with check (public.is_room_member(id));

drop policy if exists rooms_delete on public.rooms;
create policy rooms_delete on public.rooms
  for delete to authenticated
  using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- members
-- ---------------------------------------------------------------------------
drop policy if exists room_members_select on public.room_members;
create policy room_members_select on public.room_members
  for select to authenticated
  using (public.is_room_member(room_id) or user_id = auth.uid());

drop policy if exists room_members_insert on public.room_members;
create policy room_members_insert on public.room_members
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.rooms r
      where r.id = room_id
        and (r.visibility = 'community' or r.owner_id = auth.uid())
    )
  );

drop policy if exists room_members_update on public.room_members;
create policy room_members_update on public.room_members
  for update to authenticated
  using (user_id = auth.uid() or public.is_room_member(room_id))
  with check (user_id = auth.uid() or public.is_room_member(room_id));

drop policy if exists room_members_delete on public.room_members;
create policy room_members_delete on public.room_members
  for delete to authenticated
  using (user_id = auth.uid() or public.is_room_owner(room_id));

-- ---------------------------------------------------------------------------
-- room settings / race points / invites: all members are equal
-- ---------------------------------------------------------------------------
drop policy if exists room_settings_members on public.room_settings;
create policy room_settings_members on public.room_settings
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

drop policy if exists race_points_members on public.race_points;
create policy race_points_members on public.race_points
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

drop policy if exists room_invites_members on public.room_invites;
create policy room_invites_members on public.room_invites
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

-- ---------------------------------------------------------------------------
-- rides
-- ---------------------------------------------------------------------------
drop policy if exists rides_members on public.rides;
create policy rides_members on public.rides
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

drop policy if exists ride_participants_members on public.ride_participants;
create policy ride_participants_members on public.ride_participants
  for all to authenticated
  using (public.is_ride_member(ride_id))
  with check (public.is_ride_member(ride_id));

drop policy if exists ride_events_select on public.ride_events;
create policy ride_events_select on public.ride_events
  for select to authenticated
  using (public.is_ride_member(ride_id));

drop policy if exists sos_events_select on public.sos_events;
create policy sos_events_select on public.sos_events
  for select to authenticated
  using (public.is_ride_member(ride_id));

drop policy if exists sos_events_insert on public.sos_events;
create policy sos_events_insert on public.sos_events
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_ride_member(ride_id));

-- ---------------------------------------------------------------------------
-- notifications: own only; rows are written by the backend (service role)
-- ---------------------------------------------------------------------------
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- location pings: own only; backend worker uses the service role
-- ---------------------------------------------------------------------------
drop policy if exists location_pings_select on public.location_pings;
create policy location_pings_select on public.location_pings
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists location_pings_insert on public.location_pings;
create policy location_pings_insert on public.location_pings
  for insert to authenticated
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- routes: public read, seeded/managed by the backend
-- ---------------------------------------------------------------------------
drop policy if exists routes_select on public.routes;
create policy routes_select on public.routes
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- grants (Supabase roles)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.routes to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.is_room_member(uuid) to authenticated;
grant execute on function public.is_room_owner(uuid) to authenticated;
grant execute on function public.is_ride_member(uuid) to authenticated;
grant execute on function public.join_room_by_code(text) to authenticated;

-- ============================================================================
-- 20261209090000_0006_room_rpc.sql
-- ============================================================================
-- 18 · RPC for the web prototype (run after 09_room_invites)
set search_path = public, extensions;

-- Resolve a username to the auth email so the client can call signInWithPassword.
-- Prototype trade-off: anyone who knows a username can resolve its email.
create or replace function public.resolve_login_email(p_username text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.username = lower(trim(p_username))
  limit 1;
$$;

-- Create a room + settings + ordered race points in one transaction.
create or replace function public.create_room(
  p_name text,
  p_max_members int,
  p_alert_distance int,
  p_alert_delay int,
  p_points jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.rooms;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'P0001';
  end if;

  if p_points is null or jsonb_typeof(p_points) <> 'array' then
    p_points := '[]'::jsonb;
  end if;
  if jsonb_array_length(p_points) > 6 then
    raise exception 'max 6 race points' using errcode = 'P0004';
  end if;

  insert into public.rooms (name, owner_id, max_members)
  values (
    coalesce(nullif(trim(p_name), ''), 'Sunrise Run'),
    auth.uid(),
    least(20, greatest(2, coalesce(p_max_members, 8)))
  )
  returning * into r;

  update public.room_settings
  set alert_distance_m = least(10000, greatest(200, coalesce(p_alert_distance, 2000))),
      alert_delay_s = least(600, greatest(10, coalesce(p_alert_delay, 60)))
  where room_id = r.id;

  insert into public.race_points (room_id, seq, name, address, mapbox_id, geom)
  select
    r.id,
    t.ord::int,
    coalesce(nullif(t.point->>'name', ''), 'Race point ' || t.ord),
    t.point->>'address',
    t.point->>'mapbox_id',
    ST_SetSRID(ST_MakePoint(
      (t.point->>'lng')::float8,
      (t.point->>'lat')::float8
    ), 4326)::geography
  from jsonb_array_elements(p_points) with ordinality as t(point, ord);

  return public.room_details(r.id);
end;
$$;

-- Room + points + members for the lobby.
create or replace function public.room_details(p_room uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.rooms;
  pts jsonb;
  mem jsonb;
begin
  select * into r
  from public.rooms
  where id = p_room and (owner_id = auth.uid() or public.is_room_member(id));

  if not found then
    raise exception 'room not found or not a member' using errcode = 'P0005';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', rp.id,
    'seq', rp.seq,
    'name', rp.name,
    'address', rp.address,
    'mapbox_id', rp.mapbox_id,
    'lng', ST_X(rp.geom::geometry),
    'lat', ST_Y(rp.geom::geometry)
  ) order by rp.seq), '[]'::jsonb)
  into pts
  from public.race_points rp
  where rp.room_id = p_room;

  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', m.user_id,
    'name', p.name,
    'username', p.username,
    'ready_state', m.ready_state
  ) order by m.joined_at), '[]'::jsonb)
  into mem
  from public.room_members m
  join public.profiles p on p.id = m.user_id
  where m.room_id = p_room and m.left_at is null;

  return jsonb_build_object(
    'room', to_jsonb(r),
    'points', pts,
    'members', mem
  );
end;
$$;

grant execute on function public.resolve_login_email(text) to anon, authenticated;
grant execute on function public.create_room(text, int, int, int, jsonb) to authenticated;
grant execute on function public.room_details(uuid) to authenticated;

commit;
