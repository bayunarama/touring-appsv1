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
