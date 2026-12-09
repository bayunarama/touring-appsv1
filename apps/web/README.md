# RideMate Web

React 19 + TypeScript + Vite client for RideMate.

## Develop

```bash
npm install
cp apps/web/.env.example apps/web/.env
npm run dev:web
```

## Env

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_MAPBOX_TOKEN=
VITE_API_URL=http://localhost:8000
VITE_VAPID_PUBLIC_KEY=
```

## Build

```bash
npm run build:web
```

Output: `apps/web/dist`.
