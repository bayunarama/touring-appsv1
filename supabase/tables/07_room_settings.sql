-- 07 · room settings + new-room trigger
set search_path = public, extensions;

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

alter table public.room_settings enable row level security;
drop policy if exists room_settings_members on public.room_settings;
create policy room_settings_members on public.room_settings
  for all to authenticated
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

drop trigger if exists rooms_after_insert on public.rooms;
create trigger rooms_after_insert
  after insert on public.rooms
  for each row execute function public.handle_new_room();

-- join by code (needs rooms + room_members)
create or replace function public.join_room_by_code(p_code text)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare
  r public.rooms;
  active_count int;
begin
  select * into r from public.rooms where code = upper(trim(p_code)) and status <> 'ended';
  if not found then
    raise exception 'room not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.room_members where room_id = r.id and user_id = auth.uid()) then
    select count(*) into active_count from public.room_members where room_id = r.id and left_at is null;
    if active_count >= r.max_members then
      raise exception 'room full' using errcode = 'P0003';
    end if;
  end if;
  insert into public.room_members (room_id, user_id) values (r.id, auth.uid())
  on conflict (room_id, user_id) do update set left_at = null;
  return r;
end;
$$;
