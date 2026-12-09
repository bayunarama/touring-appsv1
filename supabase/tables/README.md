# Per-table SQL for the Supabase SQL Editor

Use these when a single big script hits the SQL Editor limit. Every file is small
(6–14 statements) and safe to re-run.

## Run order

| # | File | Creates |
|---|---|---|
| 00 | `00_foundation.sql` | Extensions, `set_updated_at`, code generator, membership helpers, auth/room trigger functions |
| 01 | `01_profiles.sql` | `profiles` |
| 02 | `02_bikes.sql` | `bikes` |
| 03 | `03_emergency_contacts.sql` | `emergency_contacts` |
| 04 | `04_user_settings.sql` | `user_settings`, `auth.users` trigger, backfill |
| 05 | `05_rooms.sql` | `rooms` |
| 06 | `06_room_members.sql` | `room_members` |
| 07 | `07_room_settings.sql` | `room_settings`, room trigger, `join_room_by_code()` |
| 08 | `08_race_points.sql` | `race_points` (PostGIS) |
| 09 | `09_room_invites.sql` | `room_invites` |
| 10 | `10_rides.sql` | `rides` |
| 11 | `11_ride_participants.sql` | `ride_participants` |
| 12 | `12_ride_events.sql` | `ride_events` |
| 13 | `13_sos_events.sql` | `sos_events` |
| 14 | `14_notifications.sql` | `notifications` |
| 15 | `15_push_tokens.sql` | `push_tokens` |
| 16 | `16_location_pings.sql` | `location_pings` |
| 17 | `17_routes.sql` | `routes` |
| 18 | `18_room_rpc.sql` | `resolve_login_email`, `create_room`, `room_details` RPC |
| 99 | `99_grants.sql` | Grants for `anon` / `authenticated` |

## Notes

- Run **00 first** and **99 last**.
- `04` installs the trigger on `auth.users`; it needs `profiles` + `user_settings`.
- `07` installs the room trigger and `join_room_by_code()`; it needs `rooms` +
  `room_members` + `room_settings`.
- Every table file enables RLS and creates its own policies.
- Do **not** run `../local-auth-stub.sql` on Supabase.
- Seed demo routes with `../seed.sql` after the tables are in place.
