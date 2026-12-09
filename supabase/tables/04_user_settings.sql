-- 04 · user settings + new-user trigger
set search_path = public, extensions;

create table if not exists public.user_settings (
  user_id           uuid primary key references public.profiles(id) on delete cascade,
  alert_distance_m  int not null default 2000 check (alert_distance_m between 200 and 10000),
  alert_delay_s     int not null default 60   check (alert_delay_s between 10 and 600),
  notify_sound      boolean not null default true,
  notify_vibrate    boolean not null default true,
  notify_banner     boolean not null default true,
  share_location    boolean not null default true,
  save_history      boolean not null default true,
  voice_autojoin    boolean not null default true,
  noise_suppression boolean not null default true,
  updated_at        timestamptz not null default now()
);

drop trigger if exists user_settings_set_updated_at on public.user_settings;
create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;
drop policy if exists user_settings_own on public.user_settings;
create policy user_settings_own on public.user_settings
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- backfill for accounts created before this schema
insert into public.profiles (id, username, name)
select
  u.id,
  left(lower(regexp_replace(
    coalesce(nullif(u.raw_user_meta_data->>'username', ''), split_part(coalesce(u.email, 'rider'), '@', 1)),
    '[^a-zA-Z0-9._]', '', 'g'
  )), 18) || '-' || substr(u.id::text, 1, 4),
  coalesce(u.raw_user_meta_data->>'name', 'Rider')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict do nothing;

insert into public.user_settings (user_id)
select p.id from public.profiles p
where not exists (select 1 from public.user_settings s where s.user_id = p.id)
on conflict do nothing;

