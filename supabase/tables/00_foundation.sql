-- 00 · foundation: extensions + shared functions
-- Run this first.
set search_path = public, extensions;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext   with schema extensions;
create extension if not exists pg_trgm  with schema extensions;
create extension if not exists postgis  with schema extensions;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- plpgsql bodies resolve table names at first call, so this can run before the tables exist
create or replace function public.generate_room_code()
returns text language plpgsql as $$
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

create or replace function public.is_room_member(p_room uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  select exists (
    select 1 from public.room_members m
    where m.room_id = p_room and m.user_id = auth.uid() and m.left_at is null
  ) into ok;
  return coalesce(ok, false);
end;
$$;

create or replace function public.is_room_owner(p_room uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  select exists (
    select 1 from public.rooms r where r.id = p_room and r.owner_id = auth.uid()
  ) into ok;
  return coalesce(ok, false);
end;
$$;

create or replace function public.is_ride_member(p_ride uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  select exists (
    select 1
    from public.rides r
    join public.room_members m on m.room_id = r.room_id
    where r.id = p_ride and m.user_id = auth.uid() and m.left_at is null
  ) into ok;
  return coalesce(ok, false);
end;
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  base citext;
  candidate citext;
begin
  base := coalesce(nullif(new.raw_user_meta_data->>'username', ''), split_part(coalesce(new.email, 'rider'), '@', 1));
  base := left(lower(regexp_replace(base::text, '[^a-zA-Z0-9._]', '', 'g')), 18);
  if length(base) < 3 then
    base := 'rider-' || substr(new.id::text, 1, 8);
  end if;
  candidate := base;
  if exists (select 1 from public.profiles where username = candidate) then
    candidate := base || '-' || substr(new.id::text, 1, 4);
  end if;
  insert into public.profiles (id, username, name, avatar_url)
  values (new.id, candidate, coalesce(new.raw_user_meta_data->>'name', candidate::text), new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  insert into public.user_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create or replace function public.handle_new_room()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.room_members (room_id, user_id) values (new.id, new.owner_id) on conflict do nothing;
  insert into public.room_settings (room_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
