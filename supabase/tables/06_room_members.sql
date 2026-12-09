-- 06 · room members
set search_path = public, extensions;

create table if not exists public.room_members (
  room_id     uuid not null references public.rooms(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  joined_at   timestamptz not null default now(),
  left_at     timestamptz,
  ready_state text not null default 'ready' check (ready_state in ('ready', 'weak', 'not_ready')),
  primary key (room_id, user_id)
);

create index if not exists room_members_user_idx on public.room_members(user_id);
alter table public.room_members enable row level security;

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
      where r.id = room_id and (r.visibility = 'community' or r.owner_id = auth.uid())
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

