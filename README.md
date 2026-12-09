# RideMate

Touring bareng, tetap satu grup. RideMate adalah aplikasi touring motor:
room privat, peta grup realtime, race point, deteksi rider tertinggal, SOS,
riwayat, ringkasan touring, voice room, dan Web Push.

Repo ini berisi implementasi React + FastAPI, prototipe HTML, design system,
skema Supabase, dan push server.

## Struktur

```
apps/
  web/          React 19 + TypeScript + Vite
  backend/      Python 3.12 + FastAPI
supabase/       migrasi, RLS, RPC, seed
mockup/         prototipe HTML (referensi desain)
design/         design token (mobile/ridetogether + web/ridetogether)
brief/          spesifikasi produk
sprint/         rencana sprint
push-server/    Web Push VAPID server
```

## Menjalankan

```bash
npm install
cp apps/web/.env.example apps/web/.env
```

Isi `apps/web/.env`:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_MAPBOX_TOKEN=pk....
VITE_API_URL=http://localhost:8000
VITE_VAPID_PUBLIC_KEY=...
```

Backend:

```bash
cd apps/backend
python3.12 -m venv .venv
.venv/bin/pip install -e .
cp .env.example .env
```

Isi `apps/backend/.env` dengan Supabase, LiveKit, VAPID, dan CORS.

Jalankan di dua terminal:

```bash
npm run dev:web     # http://localhost:5173
npm run dev:api     # http://localhost:8000
```

## Database

```bash
# one-paste
supabase/schema.sql
supabase/seed.sql
```

Atau terapkan `supabase/migrations/*.sql` berurutan. `supabase/tables/`
berisi file per tabel dan RPC `18_room_rpc.sql`.

## Auth

- Supabase Auth menyimpan kredensial dan sesi.
- Frontend mengirim access token ke FastAPI.
- RPC `create_room`, `join_room_by_code`, `room_details` berjalan dengan JWT
  pemanggil, jadi RLS tetap berlaku.
- Lokasi live memakai Supabase Realtime Broadcast pada channel `ride:<kode>`.

## Prototipe HTML

```bash
python3 -m http.server 8080 --directory mockup/mobile-html
```

Buka `http://localhost:8080/mobile-ridetogether.html`.

## Catatan

- Jangan commit `.env`, token rahasia, atau service-role key.
- `apps/web/.env` dan `apps/backend/.env` sudah di-ignore.
- Untuk APK Android, langkah Capacitor direncanakan terpisah.
