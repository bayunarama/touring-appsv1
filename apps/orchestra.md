# Orchestra — Apps

> AI: Read this file FIRST before any file operation. Do NOT scan the filesystem.
> Update immediately after every execution — append new files and mark features done.

## Features Implemented

- [x] Bootstrap: web PWA shell (bottom tab nav, theme, service worker) + FastAPI skeleton with health endpoint and Supabase JWT auth

---

## File Index

### Backend (`apps/backend/`)

| File | Purpose |
|------|---------|
| `api.py` | FastAPI entry, `ROUTER_MODULES`, CORS, CLI (`--port`, `--reload`) |
| `config/base.py` | `settings` (pydantic v1 BaseSettings from `.env`) |
| `router/health.py` | `GET /health/get-one` (public) |
| `models/base_response.py`, `models/metadata.py` | Response envelope, pagination |
| `auth/auth_handler.py`, `auth/auth_bearer.py` | Supabase JWT verify, `JWTBearer` (+ `X-Internal-Token`) |
| `util/helper.py` | `router_param_builder`, `is_include_schema`, `get_execution_time` |
| `tests/unit/test_api.py` | Health + JWT tests |
| `project.json` | Nx project `backend` (serve, test) |

### Web (`apps/web/`)

| File | Purpose |
|------|---------|
| `rsbuild.config.ts` | Rsbuild config, `@` alias, port 54729, `/api` proxy, `VITE_` env |
| `index.html`, `public/manifest.webmanifest`, `public/sw.js`, `public/icons/*` | PWA shell |
| `src/main.tsx` | Providers (TanStack Query), router, SW registration |
| `src/routes/index.tsx`, `src/routes/main.routes.tsx` | Router |
| `src/config/env.ts`, `src/config/menu/*` | Env access, `APP_MENU` (bottom tabs) |
| `src/components/layouts/AppLayout.tsx`, `AppBottomNav.tsx` | Mobile shell |
| `src/components/wrappers/PerfectScrollArea.tsx` | Scroll wrapper |
| `src/services/api-client.ts`, `health.service.ts` | Axios client, health call |
| `src/features/system/status/*` | Backend status card |
| `src/pages/*/` | Home, Grup, Jelajahi, Riwayat, Profil, 404 |
| `src/styles/*` | Tailwind entry, theme tokens, scrollbar styles |

### Mobile (`apps/mobile/`)

| File | Purpose |
|------|---------|
