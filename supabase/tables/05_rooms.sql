-- 05 · rooms
set search_path = public, extensions;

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

alter table public.rooms enable row level security;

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

