-- 13 · SOS events
set search_path = public, extensions;

create table if not exists public.sos_events (
  id         uuid primary key default gen_random_uuid(),
  ride_id    uuid references public.rides(id) on delete cascade,
  user_id    uuid references public.profiles(id) on delete set null,
  geom       geography(Point, 4326) not null,
  accuracy_m real,
  status     text not null default 'sent' check (status in ('sent', 'acknowledged', 'cancelled')),
  notified   jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists sos_events_ride_idx on public.sos_events(ride_id, created_at desc);
alter table public.sos_events enable row level security;

drop policy if exists sos_events_select on public.sos_events;
create policy sos_events_select on public.sos_events
  for select to authenticated
  using (public.is_ride_member(ride_id));

drop policy if exists sos_events_insert on public.sos_events;
create policy sos_events_insert on public.sos_events
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_ride_member(ride_id));

