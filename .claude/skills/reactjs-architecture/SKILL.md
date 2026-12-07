---
name: reactjs-architecture
description: Enforce mandatory folder structure, file placement, and naming conventions. Use before creating any file or component. Single source of truth for where every file goes and what it is called.
---

# Folder Structure & Naming Convention Skill

Before creating or moving any file, consult this skill to determine the correct location and name. Never guess — the rules are explicit.

## Step 1 — Determine the file type

Ask: what kind of file is this?

| File Type                                           | Go To                                                            |
| --------------------------------------------------- | ---------------------------------------------------------------- |
| React component (UI primitive, shadcn/Radix)        | [Components](#components) → `ui/`                                |
| React component (app shell — layout/header/sidebar) | [Components](#components) → `layouts/`                           |
| React component (domain-specific)                   | `src/features/{domain}/{feature}/components/`                    |
| React component (page-level route entry)            | [Pages](#pages) — thin composition file only                     |
| Custom hook (domain-scoped)                         | `src/features/{domain}/{feature}/hooks/`                         |
| Custom hook (cross-domain global)                   | [Hooks](#hooks) → `src/hooks/`                                   |
| API service / fetcher                               | [Services](#services)                                            |
| Zustand store (domain)                              | `src/features/{domain}/{feature}/store/`                         |
| Zustand store (global cross-domain)                 | [Stores](#stores) → `src/stores/`                                |
| TypeScript type / interface (domain)                | `src/features/{domain}/{feature}/types/`                         |
| TypeScript type / interface (global)                | [Types](#types) → `src/types/`                                   |
| Validation schema (domain)                          | `src/features/{domain}/{feature}/schemas/`                       |
| Validation schema (global)                          | [Schemas](#schemas) → `src/schemas/`                             |
| Helper / utility (domain)                           | `src/features/{domain}/{feature}/utils/`                         |
| Helper / utility (global)                           | [Utils](#utils) → `src/utils/`                                   |
| Constant / enum / label map (domain)                | `src/features/{domain}/{feature}/constants/`                     |
| Constant / enum / config (global)                   | [Config](#config) → `src/config/`                                |
| Table col defs, chart opts, filter maps             | `src/features/{domain}/{feature}/config/`                        |
| Mock / fixture data                                 | `src/features/{domain}/{feature}/mocks/` or `public/data/` (POC) |
| CSS, theme, variables                               | [Styles](#styles)                                                |
| Route definition, guard                             | [Routes](#routes)                                                |
| Static asset (favicon, PWA icon)                    | `public/`                                                        |
| Image/SVG imported in JS/TS                         | `src/assets/`                                                    |

---

## Components

Subfolder is determined by complexity and purpose:

| Subfolder                  | Use for                                                                                                                                                                                                                                                                                                                        | Example                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `src/components/ui/`       | **Base primitives (design-system binding)** — shadcn/Radix building blocks only; **all** elements here must visually follow the **active** `design/[platform]/[theme]/DESIGN.md` (variants, default classes, tokens). Edit these files whenever the design system switches; do not ship defaults that belong to another theme. | `Button.tsx`                                 |
| `src/components/common/`   | Shared pieces — reusable cross-feature, composed from `ui/`, no domain logic                                                                                                                                                                                                                                                   | `SearchBar.tsx`                              |
| `src/components/charts/`   | Generic chart wrappers reused across 2+ unrelated pages — no domain data hardcoded                                                                                                                                                                                                                                             | `ChartCard.tsx`, `EChartWidget.tsx`          |
| `src/components/layouts/`  | App shell structure (AppLayout, AppSidebar, AppHeader, AppFooter)                                                                                                                                                                                                                                                              | `AppLayout.tsx`                              |
| `src/components/wrappers/` | Provider wrappers + **`PerfectScrollArea`** (bounded scroll — mandatory themed scrollbar)                                                                                                                                                                                                                                      | `MapboxWrapper.tsx`, `PerfectScrollArea.tsx` |

**Import direction (one-way only):** `pages → modules → common → ui`

> **MANDATORY before any component work:** check `src/components/ui/` for existing primitives first. Reuse if found. If missing — check if shadcn/ui has the component and **install it via CLI** before writing any JSX (see `reactjs-slicing-ui` § Install shadcn Component). Only build a custom primitive if shadcn/ui has no equivalent.

### ⚠️ Domain components do NOT go in `src/components/`

`src/components/` is for **generic, domain-agnostic** code only. Any component that carries business domain meaning must go elsewhere:

| Component type                                                       | Correct location                              |
| -------------------------------------------------------------------- | --------------------------------------------- |
| Panel content, data widgets, status indicators for a specific domain | `src/features/{domain}/{feature}/components/` |
| Component shared across 2+ pages **within the same domain**          | `src/features/{domain}/components/` (domain-level, no feature subfolder) |
| Generic system reused by 2+ features                                 | `src/modules/{name}/`                         |

**Examples of violations** (do not do this):

- `src/components/sidebar/ActiveOperations.tsx` ← domain content, belongs in `features/tactical/sidebar/components/`
- `src/components/analytics/ThreatScoreGauge.tsx` ← domain content, belongs in `features/tactical/analytics/components/`
- `src/components/console/EventConsole.tsx` ← domain content, belongs in `features/tactical/console/components/`

**Shared domain component pattern** (real example from `eksternal-analytics`):

`PHEBanner` is used by both `BasinPage` and `WellsPage` (same domain, different features):
```
src/features/eksternal-analytics/
├── components/
│   └── PHEBanner.tsx     ← shared across basin + wells — not tied to a single feature
├── basin/
│   ├── config/
│   ├── hooks/
│   ├── utils/
│   └── index.ts
└── wells/
    ├── config/
    ├── hooks/
    └── index.ts
```

**Before creating any domain component**, read [features/SKILL.md](../features/SKILL.md) to pick the correct domain bucket.

**Naming:** `PascalCase` → `UserCard.tsx`, `FlightMonitor.tsx`
**Rule:** One component per file. No exceptions.

---

## Pages

Each page is a **single file** under `src/pages/`:

```
src/pages/
├── dashboard/
│   └── DashboardPage.tsx   ← route entry only — thin composition, no logic
├── administrator/
│   └── user/
│       └── UserPage.tsx
└── auth/
    └── LoginPage.tsx
```

**Naming:** folder is `kebab-case`, page file is `PascalCase` + `Page` suffix → `DashboardPage.tsx`, `LoginPage.tsx`

**Rule: Page files are composition-only.** A page file may only:

- Import and render feature components from `src/features/{domain}/`
- Import stores/hooks from `src/features/{domain}/` or `src/hooks/`
- Pass props and compose layout

**Rule: No `parts/` or `hooks/` subfolders inside `pages/`.** All supporting components, hooks, utils, stores, config, types, constants, mocks, and schemas belong in `src/features/{domain}/{feature}/` — even if currently used by only one page.

**Rule:** Never use `index.tsx` as the page entry file — the file must always be named with the `Page` suffix.

### ❌ Forbidden page structure

```
src/pages/dashboard/
├── DashboardPage.tsx
├── hooks/             ← ❌ move to features/{domain}/{feature}/hooks/
│   └── useDashboardData.ts
└── parts/             ← ❌ move to features/{domain}/{feature}/components/
    └── StatsPanel.tsx
```

### ✅ Correct structure

```
src/pages/dashboard/
└── DashboardPage.tsx   ← one file only

src/features/dashboard/
├── analytics/
│   ├── components/
│   │   └── StatsPanel.tsx
│   ├── hooks/
│   │   └── useDashboardData.ts
│   └── index.ts
```

---

## Hooks

| Scope                                                | Location                                 | Naming            |
| ---------------------------------------------------- | ---------------------------------------- | ----------------- |
| Domain-scoped (1 or more pages in the same domain)   | `src/features/{domain}/{feature}/hooks/` | `useUserList.ts`  |
| Cross-domain global (shared by 2+ unrelated domains) | `src/hooks/`                             | `usePageTitle.ts` |

**Naming:** `camelCase` + mandatory `use` prefix → `useMapFilter.ts`
**Rule:** Never place a hook in `src/pages/{page}/hooks/` — co-locate in the owning feature instead.
**Rule:** Only put a hook in `src/hooks/` when it is genuinely cross-domain and has no single domain owner.

---

## Services

```
src/services/
├── api-client.ts          ← Axios instance + interceptors (do not add service logic here)
└── modules/
    ├── auth.service.ts
    ├── user.service.ts
    └── flight.service.ts
```

**Naming:** `camelCase` + `.service.ts` suffix → `auth.service.ts`
**Rule:** One service file per resource. Never put fetching logic inside components or pages.

---

## Stores

```
src/stores/
├── useUserStore.ts
└── useAppStore.ts
```

**Naming:** `camelCase` + `use` prefix + `.ts` suffix → `useUserStore.ts`
**Rule:** Global state only. Local UI state stays in the component via `useState`.

---

## Types

```
src/types/
├── api.d.ts        ← IApiResponse<T>, IApiError, request/response interfaces
├── models.d.ts     ← Entity types: TUser, TProject, TFlight
└── theme.d.ts      ← Theme/config type extensions
```

**Naming:** `PascalCase` + `T` prefix for types, `I` prefix for interfaces → `TUser`, `IApiResponse`
**Rule:** Only global types here. If a type is used in one file only, declare it in that file.

---

## Schemas

| Scope                       | Location                            |
| --------------------------- | ----------------------------------- |
| Used by 1 page only         | `src/pages/{page}/{name}.schema.ts` |
| Used by 2+ pages / globally | `src/schemas/{name}.schema.ts`      |

**Naming:** `camelCase` + `.schema.ts` suffix → `user.schema.ts`, `auth.schema.ts`
**Rule:** Never place schemas in `utils/`, `types/`, or inside component files.

---

## Utils

```
src/utils/
├── cn.ts               ← Tailwind merge + clsx helper
├── date-formatter.ts
└── map-helpers.ts
```

**Naming:** `camelCase` → `formatDate.ts`, `mapHelpers.ts`
**Rule:** Pure functions only. No side effects, no API calls, no state.

---

## Config

```
src/config/
├── assets.ts           ← CDN base URLs and shared asset path constants
├── constants.ts        ← Static data, enums, UPPER_SNAKE_CASE values
├── env.ts              ← Type-safe env variables
└── theme-config.ts     ← Color tokens for JS-based charting (ECharts etc.)
```

**Naming:** `kebab-case` + optional `-config` suffix → `theme-config.ts`, `env.ts`
**Naming (values):** `UPPER_SNAKE_CASE` → `MAX_RETRY_COUNT`, `CDN_PHE`, `API_BASE_URL`

**Asset path rule:** CDN base URLs and shared static asset paths that are reused across 2+ pages/features go in `src/config/assets.ts`. Never hardcode them inline in page or component files.

```ts
// src/config/assets.ts
export const CDN_PHE = '/cdn/media/fusion/assets/1737863650210'
export const CDN_MAPS = '/cdn/media/maps'
```

**Query ID / data source constants** that are scoped to one feature domain go in `features/{domain}/{feature}/config/`:

```ts
// src/features/eksternal-analytics/basin/config/basin.query-ids.ts
export const BASIN_QID = {
  TOP10_WELL: '7bf9255e9ed837e2b65cb7edf45341da',
  // ...
} as const
```

---

## Styles

```
src/styles/
├── theme.css       ← @theme Tailwind 4 tokens (colors, fonts)
├── variables.css   ← CSS custom properties (:root)
└── components.css  ← Component-level CSS overrides
```

**Naming:** `kebab-case` → `theme.css`, `variables.css`

---

## Routes

```
src/routes/
├── index.tsx               ← Master RouterProvider
├── main.routes.tsx
├── admin.routes.tsx
├── auth.routes.tsx
└── guards/
    ├── AuthGuard.tsx
    └── RoleGuard.tsx
```

**Naming:** `kebab-case` + `.routes.tsx` suffix → `main.routes.tsx`
**Rule:** All route guards live here. Never implement auth/role checks inline in a page component.

---

## Quick Naming Reference

| Type            | Convention                   | Example                              |
| --------------- | ---------------------------- | ------------------------------------ |
| React Component | `PascalCase`                 | `UserCard.tsx`                       |
| Page Component  | `PascalCase` + `Page` suffix | `DashboardPage.tsx`, `LoginPage.tsx` |
| Custom Hook     | `use` + `camelCase`          | `useUserList.ts`                     |
| Service         | `camelCase` + `.service.ts`  | `auth.service.ts`                    |
| Store           | `use` + `camelCase` + `.ts`  | `useUserStore.ts`                    |
| Type            | `T` + `PascalCase`           | `TUser`                              |
| Interface       | `I` + `PascalCase`           | `IApiResponse`                       |
| Schema          | `camelCase` + `.schema.ts`   | `user.schema.ts`                     |
| Route           | `kebab-case` + `.routes.tsx` | `main.routes.tsx`                    |
| Config          | `kebab-case` + `-config`     | `theme-config.ts`                    |
| Constant        | `UPPER_SNAKE_CASE`           | `MAX_RETRY_COUNT`                    |
| CSS file        | `kebab-case`                 | `theme.css`                          |

---

## Component Cleanliness — What Must NOT Live in a Component File

UI component files (`.tsx`) must contain **only**: JSX markup, event handlers that call imported hooks/utils, and component-local `useState` / `useRef`.

Everything else must be extracted **before** writing the component:

| If you need...                             | Extract to                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Helper / formatter function                | `src/utils/{name}.ts` (global) or `features/{domain}/{name}/utils/{name}.ts` (domain)                        |
| Constant, enum, static label map           | `src/config/constants.ts` (global) or `features/{domain}/{name}/constants/{name}.ts` (domain)                |
| TypeScript type or interface               | `src/types/{module}.d.ts` (global) or `features/{domain}/{name}/types/{name}.types.ts` (domain)              |
| Validation schema (Zod)                | `src/schemas/{name}.schema.ts` (global) or `features/{domain}/{name}/schemas/{name}.schema.ts` (domain)      |
| Mock / seed data                           | `public/data/{name}.json` + service (POC) or `features/{domain}/{name}/mocks/{name}.mock.ts` (local fixture) |
| API fetch / mutation logic                 | `src/services/{module}.service.ts` called via hook                                                           |
| Derived or computed state                  | Custom hook in `features/{domain}/{name}/hooks/` or `src/hooks/`                                             |
| Config object (column defs, chart options) | `features/{domain}/{name}/config/{name}.config.ts` or `pages/{page}/{name}.config.ts`                        |

### ❌ Violations — never write these inside a `.tsx` file

```tsx
// ❌ Helper function defined inside component file
const formatDate = (d: string) => new Date(d).toLocaleDateString()

// ❌ Type defined inside component file
type TStatus = 'active' | 'inactive'

// ❌ Constant / label map inside component file
const STATUS_LABELS = { active: 'Active', inactive: 'Inactive' }

// ❌ Mock data array inside component file
const MOCK_USERS = [{ id: 1, name: 'Alice' }]

// ❌ Column definition object inside component file
const columns = [{ header: 'Name', accessor: 'name' }]

// ❌ Fetch call inside component body
const [data, setData] = useState([])
useEffect(() => { fetch('/api/users').then(...).then(setData) }, [])
```

### ❌ Page-specific violations — most common in dashboard / analytics pages

```tsx
// ❌ Sub-component defined inside a page file (molecule defined in page)
function PHEBanner({ title, description }: { title: string; description: string }) {
  return <div>...</div>
}

// ❌ Chart option builder defined inside a page file (utils defined in page)
function horizontalBarOption(data, nameKey, valueKeys, palette): EChartsOption { ... }

// ❌ Query ID / CDN constant defined inside a page file (config defined in page)
const CDN = '/cdn/media/fusion/assets/1737863650210'
const QID = { TOP10_WELL: '7bf9255e9...', ... }

// ❌ Multiple useQuery calls unwrapped inside page (hook aggregate defined in page)
const top10Well = useWidgetData(QID.TOP10_WELL, filter)
const top5OilProd = useWidgetData(QID.TOP5_OIL_PROD, filter)
// ... 8 more identical lines
```

**Corrected structure for BasinPage (real example):**

```
src/
├── config/
│   └── assets.ts                          ← CDN_PHE constant
├── components/charts/
│   └── ChartCard.tsx                      ← generic card wrapper (molecule)
├── features/eksternal-analytics/
│   ├── components/
│   │   └── PHEBanner.tsx                  ← shared domain molecule
│   └── basin/
│       ├── config/
│       │   └── basin.query-ids.ts         ← BASIN_QID constant
│       ├── hooks/
│       │   └── use-basin-charts.ts        ← all 10 useWidgetData calls
│       ├── utils/
│       │   └── basin.chart-options.ts     ← horizontalBarOption, bubbleOption, etc.
│       └── index.ts                       ← barrel export
└── pages/eksternal-analytics/basin/
    └── BasinPage.tsx                      ← thin composition only, ~130 lines
```

**Rule: a page file that contains `function` or `const` declarations other than the page export itself is wrong.** The only allowed declarations at page-file scope are:
- `export default function <Name>Page()`
- `useState` / `useRef` for page-local UI state (e.g., filter selection)
- Calls to imported hooks

Everything else → feature folder.

### ✅ Correct pattern

```tsx
// In component file — clean, import-only
import { formatDate } from "@/utils/date-formatter";
import { STATUS_LABELS } from "@/features/user/constants/user.constants";
import type { TStatus } from "@/features/user/types/user.types";
import { useUserList } from "@/features/user/hooks/useUserList";
import { USER_COLUMNS } from "@/features/user/config/user-table.config";

export function UserTable() {
  const { data, loading } = useUserList();
  return <DataTable columns={USER_COLUMNS} data={data} loading={loading} />;
}
```

---

## Feature-Level Folder Extensions

When a domain feature needs utils, constants, mocks, or config, add them as named subfolders inside the feature — never at the global level unless they are truly cross-domain:

```
src/features/{domain}/{name}/
├── components/
├── hooks/
├── store/
├── types/           ← domain types (not in src/types/)
├── utils/           ← domain-specific formatters, mappers, transformers
├── constants/       ← static maps, enums, label tables
├── config/          ← table column defs, chart options, filter maps
├── schemas/         ← Zod form schemas
├── mocks/           ← local fixture data for tests or Storybook (not public/data/)
└── index.ts
```

---

## Absolute Rules (never break these)

- ✅ Always use `@/` path alias for imports — never `../../../`
- ✅ One file = one responsibility (one component, one hook, one service)
- ✅ Extract helpers, types, constants, mocks, and config **before** writing the component
- ✅ A page file contains ONLY: `export default function <Name>Page()`, page-local `useState`/`useRef`, and calls to imported hooks
- ✅ Sub-components (molecules) that are used inside a page → `features/{domain}/components/` or `features/{domain}/{feature}/components/`, never inline in the page file
- ✅ Chart option builders (pure functions) → `features/{domain}/{feature}/utils/`
- ✅ Data source constants (query IDs, table names) → `features/{domain}/{feature}/config/`
- ✅ CDN base URLs and shared asset paths → `src/config/assets.ts`
- ✅ Generic chart card wrappers reused across pages → `src/components/charts/`
- ✅ Domain components shared across 2+ features within same domain → `src/features/{domain}/components/` (at domain root, not feature subfolder)
- ❌ Never define a helper function, type, constant, mock, or config object inside a `.tsx` component file
- ❌ Never define a sub-component function inside a page file (even a "local" one)
- ❌ Never use `style={{ }}` for static values — colors, font sizes, spacing, border-radius, and fixed dimensions must be Tailwind `className`
- ❌ Never hardcode hex/rgb/rgba in `style={{ }}` or as Tailwind arbitrary color `bg-[#hex]` / `text-[#hex]` — use CSS variable tokens from `variable.css`
- ❌ Never create files directly in `src/` without a subfolder
- ❌ Never cross-import between `pages/` — use stores or services
- ❌ Never put API logic in a component or page file
- ❌ Never create a new top-level folder without team agreement

### Inline style — decision tree

```
Need to set a style?
  │
  ├─ Static value → className (Tailwind utility or arbitrary)
  │   fontSize: '14px'     → className="text-sm"
  │   width: 300            → className="w-[300px]"
  │   color: '#333'         → className="text-(--text-color-primary)"
  │   borderRadius: '1rem'  → className="rounded-[1rem]"
  │
  ├─ Dynamic brand color / gradient / animation → styled-components + CSS var()
  │   background: `linear-gradient(…#006CB7…)` →
  │     styled-components: `background: linear-gradient(…var(--phe-gradient-start)…)`
  │     + define --phe-gradient-start in variable.css :root AND .dark
  │
  └─ Runtime-computed value (from props/calculation) → style={{ }} allowed
      minHeight: height         ✅ (height comes from prop)
      '--duration': `${d}s`     ✅ (CSS custom property from useRef math)
      height: containerPx       ✅ (computed from ResizeObserver)
```

**Dark/light mode contract** — all color values must survive theme switch:
- Use semantic tokens: `text-foreground`, `bg-card`, `border-border`, `text-muted-foreground`
- Custom colors: define in `variable.css` both `:root {}` (light) and `.dark {}` blocks
- Never: `className="bg-[#1B1E26]"` — hardcoded hex doesn't switch with theme

> Detailed rules and validation checklist: [references/architecture-rules.md](references/architecture-rules.md)
