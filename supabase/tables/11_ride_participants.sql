-- 11 · ride participants
set search_path = public, extensions;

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
alter table public.ride_participants enable row level security;
drop policy if exists ride_participants_members on public.ride_participants;
create policy ride_participants_members on public.ride_participants
  for all to authenticated
  using (public.is_ride_member(ride_id))
  with check (public.is_ride_member(ride_id));

