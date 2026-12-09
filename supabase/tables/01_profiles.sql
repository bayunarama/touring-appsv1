-- 01 · profiles
set search_path = public, extensions;

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    citext not null unique,
  name        text not null default '',
  avatar_url  text,
  city        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_username_format check (
    char_length(username) between 3 and 24
    and (username::text) !~ '[^a-zA-Z0-9._]'
  )
);

create index if not exists profiles_username_trgm_idx
  on public.profiles using gin ((username::text) gin_trgm_ops);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

