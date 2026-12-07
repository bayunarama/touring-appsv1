# Env Template — ReactJS Stack (Vite)

Gunakan file ini sebagai referensi template env files untuk project ReactJS + Vite.
Semua file env berada di dalam folder `env/` di root app.

---

## Struktur Folder

```
apps/{app}/env/
├── .env              ← dev (gitignored)
├── .env.example      ← placeholder, committed
├── .env.staging      ← staging build (gitignored)
└── .env.production   ← production build (gitignored)
```

---

## Template env/.env.example (committed)

```env
# App
VITE_APP_NAME=
VITE_APP_ENV=

# API
VITE_API_BASE_URL=

# Auth
VITE_AUTH_TOKEN_KEY=

# Map (Mapbox)
VITE_MAPBOX_TOKEN=

# Feature Flags
VITE_FEATURE_DARK_MODE=

# Monitoring / Analytics
VITE_SENTRY_DSN=
```

## Template env/.env (dev, gitignored)

```env
# App
VITE_APP_NAME=MyApp
VITE_APP_ENV=development

# API
VITE_API_BASE_URL=https://dev-api.example.com

# Auth
VITE_AUTH_TOKEN_KEY=auth_token

# Map (Mapbox)
VITE_MAPBOX_TOKEN=<YOUR_MAPBOX_PUBLIC_TOKEN>

# Feature Flags
VITE_FEATURE_DARK_MODE=false

# Monitoring / Analytics
VITE_SENTRY_DSN=
```

---

## Template src/config/env.ts

```ts
const env = {
  app: {
    name: import.meta.env.VITE_APP_NAME ?? 'App',
    env: import.meta.env.VITE_APP_ENV ?? 'development',
  },
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  },
  auth: {
    tokenKey: import.meta.env.VITE_AUTH_TOKEN_KEY ?? 'auth_token',
  },
  map: {
    mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN ?? '',
  },
  feature: {
    darkMode: import.meta.env.VITE_FEATURE_DARK_MODE === 'true',
  },
  monitoring: {
    sentryDsn: import.meta.env.VITE_SENTRY_DSN ?? '',
  },
} as const;

export default env;
```

---

## Usage in Component

```ts
import env from '@/config/env';

const apiUrl = env.api.baseUrl;
const token = env.map.mapboxToken;
```

---

## vite.config.ts — envDir Setup

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  envDir: './env',   // tells Vite to load env files from apps/{app}/env/
})
```
