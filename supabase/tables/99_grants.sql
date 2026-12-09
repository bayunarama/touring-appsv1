-- 99 · grants (run last)
set search_path = public, extensions;

grant usage on schema public to anon, authenticated;
grant select on public.routes to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.is_room_member(uuid) to authenticated;
grant execute on function public.is_room_owner(uuid) to authenticated;
grant execute on function public.is_ride_member(uuid) to authenticated;
grant execute on function public.join_room_by_code(text) to authenticated;

