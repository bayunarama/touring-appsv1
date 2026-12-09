# RideMate Web — AI Guide

## Stack

- React 19 + TypeScript + Vite
- React Router 7
- Supabase Auth + Realtime
- Mapbox GL
- CSS tokens copied from `design/mobile/ridetogether`

## Layout

```
src/
  components/    shell, tabs, icon sprite
  context/       AuthContext
  lib/           api client, config, format, types
  pages/         one file per screen
  styles/        tokens.css, app.css, shell.css
```

## Rules

- Do not add new CSS frameworks. Use the existing classes in `src/styles/app.css`.
- Read design tokens from `design/mobile/ridetogether/DESIGN.md`.
- API calls go through `src/lib/api.ts`; it forwards the Supabase access token.
- `VITE_API_URL` must point to FastAPI.
- Never commit `.env`.

## Commands

```bash
npm run dev:web
npm run build:web
```
