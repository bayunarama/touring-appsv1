# RideTogether — Mobile Touring Prototype

A dark-mode, clickable prototype for a motorcycle touring companion: group rooms,
live rider map, multi-point race points, separation alerts, SOS, ride summary, and a
simulated voice room.

Built from `brief/RideTogether-design-spec.md` with the `ridetogether` mobile design
system. Everything is static: no backend, no real location, no microphone access, and
no real audio.

## What's inside

| Path | Contents |
|---|---|
| `mockup/mobile-html/mobile-ridetogether.html` | All 15 screens + overlays and interactions |
| `mockup/mobile-html/css/styles.css` | Prototype component layer |
| `mockup/mobile-html/css/ridetogether/` | Theme-pinned design tokens |
| `mockup/mobile-html/js/map.js` | Mapbox live/summary map + fallback |
| `design/web/ridetogether/` | DESIGN.md, variable.css, tailwind.css |
| `brief/00_OVERVIEW.md` | Stage (MVP), platform (PWA), scope |
| `brief/RideTogether-design-spec.md` | Product/UI specification |
| `apps/web/` | PWA — React 18 + TypeScript + Rsbuild + Tailwind v4 ([AI_GUIDE](apps/web/AI_GUIDE.md)) |
| `apps/backend/` | API — Python 3.10 + FastAPI ([AI_GUIDE](apps/backend/AI_GUIDE.md)) |

## Develop the app

One-time setup (Node 20+, Python 3.10):

```bash
npm install
npm run setup:backend
cp apps/web/env/.env.example apps/web/env/.env
cp apps/backend/.env.example apps/backend/.env
```

Run web (http://localhost:54729) and API (http://127.0.0.1:39197, Swagger at `/docs`) together:

```bash
npm run dev
```

The web dev server proxies `/api/*` to the API. Supabase is not set up yet; the API boots
without it and `GET /health/get-one` reports `supabase_configured: false`.

## Run the HTML prototype

```bash
python3 -m http.server 8080 --directory mockup/mobile-html
```

Open http://localhost:8080/mobile-ridetogether.html

## Mapbox

The live map, race-point search, and route use Mapbox when a public token is present.
Without a token the app falls back to the built-in SVG demo map and local suggestions.

```bash
cp mockup/mobile-html/js/mapbox-config.example.js mockup/mobile-html/js/mapbox-config.js
```

Put a **public** token (`pk.…`) in that file. Required scopes: `styles:tiles`,
`styles:read`, `fonts:read`, `geocoding`, `directions`. `mapbox-config.js` is ignored by
git. Never use a secret token (`sk.…`) in the client.

## Voice

The voice room is a **UI simulation**: one headset icon on the live map opens the voice
sheet, where self mute, participant status, open mic / hold-to-talk, output, noise
suppression, auto-join, and mic test live. There is no lobby voice card; starting a ride
auto-joins (with a simulated mic permission prompt). Only the current rider’s voice can be
changed. No audio is recorded or transmitted.

For a real implementation, LiveKit is the recommended WebRTC SFU (open source, Android
SDK, free cloud tier); Jitsi is a self-hosted alternative. A token service is required.

## Notes

- Demo rider positions and metrics are static sample data around Lembang.
- Race points are ordered stops; order follows insertion.
- The live map is a driving view: pitched/heading-up, self navigation arrow, thick route,
  3D buildings. All floating controls are on the right; the compact top bar has a timer
  and connection signal with no `LIVE` label.
- One compact top card combines the room/timer row (with a plain connection icon + `Aman`/
  `Tidak aman` text), the next-turn + destination/ETA row (ETA in an accent chip), and the
  separated-rider alert row, separated by hairlines.
- Floating controls are left-aligned in a tight 8 px rail: zoom, single headset voice icon,
  and SOS, all rounded squares. The end-ride action sits in the rider sheet’s race-point
  row as a red “Akhiri” text button; the sheet has no dropdown chevron.
- The rider sheet starts collapsed and can be expanded/collapsed by header, chevron, or
  drag handle. Map zoom controls hide while it is expanded.
- The Mapbox attribution is shown in the map sheet and summary card.

---

## AI agent tooling (vibe-base boilerplate)

This repo also carries the vibe-base agent setup: `.claude/` (rules, skills, agents, commands, hooks), [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md), `.mcp.json`, `nx.json`, `package.json`, `scripts/dev.mjs`, the `apps/` workspace (app code is scaffolded there by the `bootstrap-project` skill) and the `design/web/fusion` theme. See [`AGENTS.md`](AGENTS.md) for the full workflow.

Notes:
- Mapbox tokens in the skill docs are placeholders (`<YOUR_MAPBOX_PUBLIC_TOKEN>`); use your own token via env/config, never commit it.
- `bootstrap-project` needs `SCAFFOLD_URL` and `SCAFFOLD_API_KEY` in your environment; the design-token MCP reads `DESIGN_TOKEN_MCP_URL`. Never commit their values.
