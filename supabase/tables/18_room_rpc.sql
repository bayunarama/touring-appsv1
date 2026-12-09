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
