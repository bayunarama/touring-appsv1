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
