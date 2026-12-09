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
