# RideMate API — AI Guide

## Stack

- Python 3.12 + FastAPI
- Supabase REST/RPC with the caller JWT (RLS preserved)
- LiveKit token signing
- Web Push (VAPID)

## Layout

```
app/
  main.py        FastAPI app + CORS
  auth.py        bearer token -> Supabase user
  config.py      env settings
  supabase.py    REST/RPC proxy
  schemas.py     request models
  services.py    shared queries
  routers/       me, rooms, rides, routes, settings, voice, push
```

## Rules

- Do not use a service-role key. Requests must run with the caller JWT.
- Keep RLS in Supabase as the source of truth.
- New endpoints go under `/api`.
- Never commit `.env`, VAPID private key, or LiveKit secret.

## Commands

```bash
cd apps/backend
.venv/bin/uvicorn app.main:app --reload --port 8000
```
