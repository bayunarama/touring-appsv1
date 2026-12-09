-- 02 · bikes
set search_path = public, extensions;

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
alter table public.bikes enable row level security;
drop policy if exists bikes_own on public.bikes;
create policy bikes_own on public.bikes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

