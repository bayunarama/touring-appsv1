-- 09 · room invites
set search_path = public, extensions;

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
alter table public.room_invites enable row level security;
drop policy if exists room_invites_members on public.room_invites;
create policy room_invites_members on public.room_invites
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

