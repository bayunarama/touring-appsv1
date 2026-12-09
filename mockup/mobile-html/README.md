# RideMate — Mobile Prototype

High-fidelity, clickable prototype for the RideMate group touring app, built to
`brief/RideTogether-design-spec.md` with the `ridetogether` mobile design system.

## Run it

```bash
# from the project root
npx serve mockup/mobile-html
```

Then open `http://localhost:3000/mobile-ridetogether.html`.

The file also opens directly (`file://`) — only the Google Fonts import needs network.
Everything else is local CSS + inline SVG, with no build step.

Deep links for reviews/screenshots:

```
mobile-ridetogether.html?screen=auth
mobile-ridetogether.html?screen=register
mobile-ridetogether.html?screen=home
mobile-ridetogether.html?screen=map
mobile-ridetogether.html?screen=lobby
mobile-ridetogether.html?screen=summary
```

## Akun & sesi

Masuk dan daftar berjalan sebelum onboarding:

- **Masuk** (`?screen=auth`) — Google atau username + password.
- **Daftar** (`?screen=register`) — nama, username, email, password, atau Google.
- Sesi disimpan di `localStorage` (`rt_auth`). Tanpa `?screen`, routing otomatis:
  belum masuk → Masuk, sudah masuk → Home.
- **Keluar** ada di Profil dan menghapus sesi.

Autentikasi disimulasikan: tidak ada backend, email, atau password yang dikirim.
Google memakai pemilih akun palsu; “Lupa password” hanya menampilkan toast.

## Mapbox

Peta grup dan peta ringkasan memakai **Mapbox GL JS v3** jika tersedia public token.
Tanpa token, aplikasi otomatis memakai peta SVG bawaan dan menampilkan chip
“Peta demo” — jadi prototipe tetap jalan offline.

Buat `mockup/mobile-html/js/mapbox-config.js` (file ini di-gitignore):

```js
window.RIDETOGETHER_MAPBOX_TOKEN = 'pk.…';
```

Atau untuk uji cepat tanpa mengubah file:

```
http://localhost:8080/mobile-ridetogether.html?screen=map&token=pk.…
```

Paksa mode demo (SVG) tanpa menyentuh token:

```
http://localhost:8080/mobile-ridetogether.html?screen=map&map=off
```

> Uji dari HP lewat IP LAN (`http://10.x.x.x:8080`) hanya berhasil jika token tidak
> dibatasi URL, atau IP tersebut ditambahkan ke URL restrictions token.

Gunakan **public token** (`pk.…`) dengan scope `styles:tiles`, `styles:read`,
`fonts:read`, `geocoding`, dan `directions` (untuk pencarian race point dan rute).
Jangan pernah memakai secret token (`sk.…`) di browser. Batasi token per URL
(`localhost:8080` dan domain produksi).

## Race points

Create Room mendukung hingga **6 race point** berurutan:

- Cari tempat lewat Mapbox Geocoding (saran lokal dipakai lebih dulu, dan menjadi
  fallback saat offline/token tanpa scope geocoding).
- Titik tampil di review sheet, lobby, peta live (marker bernomor + chip titik
  berikutnya), dan ringkasan.
- Rute antartitik memakai Mapbox Directions API; jika gagal, garis rute demo tetap
  dipakai dan marker titik tetap tampil.
- Urutan mengikuti urutan penambahan; hapus lalu tambah untuk mengubah urutan.

## Screens

| # | Screen | Notes |
|---|---|---|
| 01 | Splash | Brand entry |
| 02 | Onboarding | Three product promises |
| 03 | Izin lokasi | Permission explained before request |
| 04 | Home | Greeting, active ride, primary CTA, month summary, recent rides |
| 05 | Buat room | Short form, up to 6 searchable race points, separation settings, review sheet |
| 06 | Gabung room | Six-box invite code, paste link, room preview |
| 07 | Lobby | Invite code, member readiness, equal-member rule, start ride |
| 08 | Peta grup | Driving view (3D/pitched), compact timer, numbered race points, voice dock, rider list, SOS, end ride |
| 09 | Alert | Critical separation, tracking quality, recovery timeline |
| 10 | Ringkasan | Route, metrics, GPS-gap disclosure, share |
| 11 | Grup | Active room, invitations, finished rooms |
| 12 | Jelajahi | Route discovery (MVP-minimal) |
| 13 | Riwayat | Monthly summary + ride list |
| 14 | Profil | Rider, motorcycle, settings entry |
| 15 | Pengaturan | Alert thresholds, notifications, privacy, emergency contacts |

Overlays reachable from the map: **rider detail**, **SOS hold-to-send**, **end-ride confirmation**.

## Voice (LiveKit Cloud)

Voice is real when the local token server has LiveKit credentials. Without them the
UI falls back to the earlier simulation automatically.

**Setup**

1. Create a free LiveKit Cloud project (Build plan).
2. Create `mockup/mobile-html/.env` (gitignored):

   ```
   LIVEKIT_URL=wss://xxxx.livekit.cloud
   LIVEKIT_API_KEY=APIxxxxxxxx
   LIVEKIT_API_SECRET=xxxxxxxx
   ```

3. Run the token server:

   ```bash
   python3 mockup/mobile-html/livekit-token-server.py
   ```

   It listens on `http://0.0.0.0:8787`. The client derives the host from the page
   URL, so a phone on the LAN reaches the same server.

4. Start a ride. Voice joins room `sunrise-run`; open the headset sheet to see
   real participants and mute state.

> Mic access needs a secure context. `http://localhost:8080` works on desktop;
> on a phone use an HTTPS tunnel (ngrok/cloudflared) or add the LAN origin to
> Chrome's “insecure origins treated as secure” flag.

- The token server signs short-lived room-scoped JWTs with the API secret. The
  secret never reaches the browser and is never committed.
- **Voice dock** on the live map: one 42 px rounded-square headset icon. Tap it to join when disconnected, or to open the voice sheet when connected; the icon turns green while connected. Count, mute, hold-to-talk, output, and settings live inside the sheet. No wide dock panel.
- **Rider sheet** starts collapsed (header + next race point) and expands/collapses by tapping the header or dragging the handle. The chevron/dropdown is removed. The red “Akhiri” text button sits in the race-point row. The map refits after every resize, and the zoom controls hide while it is expanded.
- **Auto-join** is on by default. Starting a ride joins voice when mic permission is granted; otherwise the mic permission card appears.
- **Voice sheet** (map icon, Profile, or Settings): self mute, mic mode (`Mic terbuka` default, or hold-to-talk), output (Speaker/Bluetooth/Earpiece), noise suppression, auto-join, mic test, participant count, and live participant status.
- **Only self controls.** There is no host control, no muting other riders, and no room-wide voice setting.
- **No recording.** Audio is Opus over WebRTC; nothing is stored.
- For production, self-host `livekit-server` + coturn; the token endpoint stays the same.

## Driving map

The live map is a **driving view**, not a top-down overview:

- Camera pitch ~52°, heading-up (~18°), zoom ~15.8, centred ahead of the rider.
- Self marker is a navigation arrow; the route is a thick accent line; 3D buildings add
  depth. The rider sheet and race-point chip keep the group context that is off-screen.
- **One compact top card** combines three rows with hairline separators:
  - room row: back, room name + member count, live dot + elapsed timer, and a plain
    connection icon + text status (`Aman` / `Tidak aman`, no container, no `LIVE` label);
  - nav row: turn icon, distance and direction, destination race point, and a highlighted
    accent chip for remaining distance + ETA (demo route math, not turn-by-turn);
  - alert row: warning icon, separated-rider summary (“Andra tertinggal · 2,4 km”), chevron.
  The nav row hides when the room has no race point.
- All floating controls are **left-aligned**: map zoom/recenter, the single voice icon, and
  SOS in a tight 8 px rail. Every action uses the same rounded-square treatment as the
  layer control (12 px radius, dark glass); no circular action buttons. The end-ride action
  now lives in the rider sheet’s race-point row as a red “Akhiri” text button. The sheet
  expands/collapses from the header or drag handle; the dropdown chevron is removed.
- Without Mapbox, the fallback SVG map stays top-down; the rest of the UI is unchanged.

## Product rules honoured

- **Equal members.** No leader / sweep / admin badges anywhere. Room creation does not
  grant authority; start and end actions are available to every member.
- **Stale is not live.** Weak-GPS and last-known positions are dashed, carry a status
  word, and always show the age of the update.
- **Status is never colour-only.** Every state pairs colour with an icon and/or a label.
- **Tracking transparency.** A persistent active-ride timer (pulsing dot + elapsed time,
  no `LIVE` badge) is visible during a ride; the permission screen states when sharing
  starts and stops.
- **SOS honesty.** The sheet says SOS notifies members and emergency contacts and is not
  a replacement for emergency services.
- **Leave without ending.** The end dialog offers "Keluar tanpa mengakhiri touring", so a
  member can leave while the group keeps riding.

## Files

```
design/mobile/ridetogether/   tokens, tailwind map, DESIGN.md
mockup/mobile-html/
  mobile-ridetogether.html    all screens + interactions
  css/styles.css              component layer
  css/ridetogether/           theme-pinned tokens
  js/map.js                   Mapbox live + summary map, fallback logic
  js/mapbox-config.js         local token (gitignored)
```

> Prototype only: timers, rider positions, and voice are simulated. No real location,
> microphone, audio, push, or backend calls are made. With a token, the live map uses
> Mapbox tiles, race point search uses Geocoding, and the route uses Directions; without
> a token the app falls back to the local SVG map and local place suggestions.
