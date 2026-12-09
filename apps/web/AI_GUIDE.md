# AI Guide — apps/web (RideTogether PWA)

React 18 + TypeScript + **Rsbuild** + Zustand + TanStack Query + Tailwind v4 (+ shadcn/ui when a primitive is needed). Mobile-first PWA, dark-only.

## Commands

| Task | Command (from repo root) |
|---|---|
| Dev server (port 54729, `/api` → backend 39197) | `npm run dev --workspace web` |
| Web + backend together | `npm run dev` |
| Type check | `npm run typecheck --workspace web` |
| Production build | `npm run build --workspace web` |

## Project Docs

| Doc | What | When |
|---|---|---|
| **`design/web/ridetogether/DESIGN.md`** | Active design system (RideTogether) | Any UI work |
| `brief/00_OVERVIEW.md` | Stage (MVP), platform (PWA), scope | Before planning a feature |
| `brief/RideTogether-design-spec.md` | Screens, journeys, acceptance criteria | Feature work |
| `.claude/rules/architecture.md` | Stack + placement rules | Before creating a file |

## Documentation Map (skills)

| Need | Skill |
|---|---|
| Folder placement | `reactjs-architecture`, `reactjs-features`, `reactjs-modules` |
| Pages, routes, menu | `reactjs-app-layout`, `reactjs-menu-config` |
| Styling and tokens | `reactjs-ui-styling`, `reactjs-design-system`, `uiux` |
| State and data | `reactjs-state-management`, `reactjs-tanstack-query`, `reactjs-service` |
| Forms | `reactjs-form` |
| Map | `reactjs-map` |
| Responsive and scrolling | `reactjs-responsive` |

## Decisions that override skill examples

- **Bundler is Rsbuild** (`rsbuild.config.ts`), not Vite. Env files still live in `env/` with the `VITE_` prefix (loaded by `loadEnv`); read them only through `src/config/env.ts`.
- **Icons:** Phosphor Web CSS from the `@phosphor-icons/web` package (imported in `main.tsx`), rendered with `renderIcon()` from `@/utils/icon-renderer`. No CDN proxy, no `@phosphor-icons/react`.
- **Shell:** `AppLayout` = scrollable main (`PerfectScrollArea`) + bottom tab bar from `APP_MENU`. No sidebar/header; focused flows (create/join room, lobby, live map, summary) should use a layout without the tab bar.
- **Styles:** `src/styles/variables.css` and `theme.css` are copies of `design/web/ridetogether/{variable,tailwind}.css` (font `@import` removed; fonts load in `index.html`). Re-copy after changing the theme.
- **`cn`** lives in `@/utils/cn` (`components.json` points shadcn there).
- **PWA:** `public/manifest.webmanifest`, `public/sw.js` (registered only in production builds), icons in `public/icons/`.
