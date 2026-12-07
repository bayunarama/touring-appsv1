---
name: reactjs-ui-styling
description: Comprehensive guide for creating beautiful, accessible user interfaces in this React project. Covers design token wiring, shadcn/ui component styling, Tailwind CSS utility patterns, responsive layouts, dark mode, theme switching, and icon usage — all aligned to the active design system resolved from design/design-system.md. Use when building UI, fixing visual drift, implementing components, adding dark/light mode, or aligning any visual output to DESIGN.md contracts.
argument-hint: "[component, layout, or styling concern]"
---

# UI Styling Skill (React / TypeScript)

Comprehensive skill for building and maintaining UI in this project — combining shadcn/ui component primitives, Tailwind CSS utility styling, the active design system token chain, and Phosphor icons.

---

## When to Use This Skill

Use when:
- Building any new UI component or page
- Fixing visual drift (wrong colors, wrong font, wrong spacing)
- Wiring design tokens to shadcn/ui variants
- Implementing responsive or mobile-first layouts
- Adding or fixing dark mode
- Switching design system theme
- Adding icons
- Aligning composition patterns to `DESIGN.md`

---

## Core Stack

| Layer | Tool | Role |
|-------|------|------|
| Component primitives | shadcn/ui (Radix UI) | Behavior, keyboard, ARIA, focus management |
| Styling | Tailwind CSS v4 | Utility classes mapped to design tokens |
| Custom CSS (when needed) | styled-components | Scoped styles for dynamic/complex cases not coverable by Tailwind |
| Design tokens | `design/[platform]/[theme]/` | Source of truth for all visual values |
| Icons | Phosphor Web CSS | Only allowed icon source |

---

## Mandatory Co-load

**When building any new UI inside `src/features/`**, always load `reactjs-features` skill alongside this one. It defines the required folder scaffold (types → store → hook → component) that all feature code must follow.

---

## Quick Decision Guide

If the task is specific, load the matching skill instead of doing it inline:

- Switching Tactical ↔ Fusion or any theme — `reactjs-switch-theme`
- Mobile layout broken, breakpoints needed — `reactjs-responsive`
- Header/sidebar/main overlap — `reactjs-app-layout`
- Sidebar visual, active state, CSS vars — `reactjs-sidebar`
- Adding or resizing icons — `reactjs-icon`
- Table / list visual, pagination style — `reactjs-data-display`
- Form, validation, controlled inputs, field layout — `reactjs-form`
- Map integration, Mapbox layers, markers, popups — `reactjs-map`
- Chart integration, ECharts, responsive resize, themes — `reactjs-chart`

---

## Reference Navigation

### Skills
- `reactjs-switch-theme` — Swap `variables.css` + `tailwind.css`; font verification; dark mode default
- `reactjs-responsive` — Mobile-first breakpoints, page containers, `PerfectScrollArea`, table mobile patterns
- `reactjs-app-layout` — AppLayout, AppHeader, route wiring, non-overlapping layout regions
- `reactjs-sidebar` — AppSidebar, active state, CSS vars, header offset, shadcn Sidebar override
- `reactjs-icon` — Phosphor Web CSS, `renderIcon()`, weight variants, CDN proxy setup
- `reactjs-data-display` — DataTable, DataList, infinite scroll, pagination visual patterns
- `reactjs-routing` — Route registration, lazy imports, `main.routes.tsx` pattern
- `reactjs-form` — Form layout, React Hook Form + Zod wiring, field error display, controlled inputs
- `reactjs-map` — Mapbox GL JS integration, layer setup, marker/popup patterns, token config, design token alignment
- `reactjs-chart` — ECharts integration, chart component wrappers, theme token wiring, responsive resize, chart type patterns

### Component Library
- `references/shadcn-components.md` — Complete component catalog
- `references/shadcn-accessibility.md` — Accessibility patterns

### Styling System
- `references/tailwind-utilities.md` — Core utility classes
- `references/tailwind-responsive.md` — Responsive design
- `references/tailwind-customization.md` — Configuration and extensions

### Quality & Templates
- `references/checklist.md` — Pre-execution validator and post-implementation compliance checklist
- `references/coding-rules.md` — Allowed patterns, forbidden patterns, styling priority order
- `references/component-templates.md` — Code templates per component hierarchy layer

---

## Execution Workflow

### Step 1 — Resolve Active Theme

> Skip this step if `design/design-system.md` and `DESIGN.md` have already been read in the current session — the token context is already in the conversation window.

If not yet loaded:
```
Read("design/design-system.md")
```
Extract `platform` and `theme`. Override with task context if an explicit stack is mentioned.

```
Read("design/{platform}/{theme}/DESIGN.md")
```
Load visual contract, token map, composition patterns, and forbidden patterns.

> Never assume token names. Every color, spacing, radius, and typography class must be traceable to the active `DESIGN.md`.

### Step 2 — Create Todo Checklist

Before writing any code, create a todo checklist using `TodoWrite` to track all implementation steps for the task. Break it down by component/section. Update each item to `in_progress` when started and `completed` when done.

Example structure:
```
[ ] Resolve active theme
[ ] <Component A> — layout skeleton
[ ] <Component A> — token wiring
[ ] <Component B> — layout skeleton
[ ] <Component B> — token wiring
[ ] Verify: Pre-Submission Checklist
```

Mark todos in real time — do not batch-complete at the end.

### Step 3 — Run Pre-Execution Validator

Before writing any code, run through `references/checklist.md` Pre-Execution Validator (Steps 1–4). Any failure = task blocked.

### Step 4 — Determine file placement

Before creating any file, load `reactjs-architecture` and determine the correct folder and name.

| Situation | Load skill |
|---|---|
| Need to decide where a new file goes (page, feature, component, store, etc.) | `reactjs-architecture` |
| Creating a new feature (`src/features/{name}/`) | `reactjs-features` |
| Creating or extending a reusable module used by 2+ features (`src/modules/{name}/`) | `reactjs-modules` |

**Quick rule:** new page-scoped UI → `features/`. Reused across 2+ features → `modules/`. Generic primitive → `components/ui/`. Page file → `pages/` (renders one Feature only).

#### Page / Feature split — mandatory pattern

Every route must follow this two-layer structure:

```
src/pages/{name}/{Name}Page.tsx          ← thin wrapper, renders ONE Feature, no logic
src/features/{name}/{Name}Feature.tsx    ← all state, effects, layout, and sub-components
src/features/{name}/parts/               ← internal sub-components used only by this feature
```

**`{Name}Page.tsx`** — must contain ONLY the feature import + render. No state, no hooks, no JSX beyond the feature component:

```tsx
import { ExampleFeature } from '@/features/example/ExampleFeature'

export default function ExamplePage() {
  return <ExampleFeature />
}
```

**`{Name}Feature.tsx`** — owns everything else: data fetching, loading/error states, layout skeleton, and composition of `parts/` sub-components.

**`parts/`** — sub-components that are internal to the feature. They are never imported from outside `features/{name}/`. If a component is used by 2+ features, promote it to `modules/` or `components/`.

---

### Step 5 — Build

Build components using **Tailwind CSS utility classes** mapped to active design tokens by default.

**shadcn/ui primitives are optional** — use them only when the task explicitly requests it, or when the component requires complex behavior that Tailwind alone cannot provide (keyboard navigation, focus traps, portals, ARIA patterns). If shadcn is not requested, build with plain semantic HTML + Tailwind.

When shadcn IS requested or needed for behavior, refer to `references/shadcn-components.md` for the component catalog and map each UI element to the matching primitive. Override default shadcn classes to match the active `DESIGN.md`.

Follow `references/coding-rules.md` for styling priority order, token usage, component structure, and forbidden patterns.

Use `references/component-templates.md` for code templates per component layer.

After creating a new page component, register the route — load skill `reactjs-routing`.

### Step 6 — Verify

Run through `references/checklist.md` Post-Implementation section before submitting.

---

## HTML → React: `data-ui` Migration Layer

When converting HTML mockups to React components, use `data-ui` attributes as shadcn component hints. Full mapping table and conversion rules: `references/data-ui-mapping.md`.

---

## Core Rules (always apply)

### `/components/ui` Rule — Optional
- shadcn/ui primitives from `@/components/ui/` are **optional by default** — use them only when explicitly requested or when behavior requires it (keyboard nav, focus traps, ARIA, portals)
- Default approach: plain semantic HTML (`<button>`, `<input>`, `<select>`) styled with Tailwind tokens
- When shadcn IS used, never accept default visual output — always override tokens/variants to match active `DESIGN.md`
- When shadcn IS used, keep behavior props intact: `asChild`, `aria-*`, `data-*`, controlled values, refs

### Token Contract
- Every color, spacing, radius, and typography class must map to a token in the active `DESIGN.md`
- Zero hardcoded hex values — zero arbitrary Tailwind values when a token covers the case
- Tailwind default palette (`blue-*`, `gray-*`, etc.) is never allowed

### Scroll Contract
- **Always** use `PerfectScrollbar` from `react-perfect-scrollbar` for any scrollable container
- **Never** use `overflow-y-auto`, `overflow-auto`, or shadcn `ScrollArea` — both are forbidden
- Wrap PS with a parent `div` that has an explicit height (`h-full`, `flex-1 min-h-0`, `max-h-*`) + `overflow-hidden`
- Pass `style={{ height: '100%' }}` to `<PerfectScrollbar>` when inside a flex-grow container
- CSS must be imported once globally: `@import "react-perfect-scrollbar/dist/css/styles.css"` in `index.css`
- Scrollbar appearance is controlled via `.ps__rail-y` / `.ps__thumb-y` overrides in `index.css` — do not inline styles on the scrollbar

### styled-components Contract (Custom CSS only)

Use `styled-components` **only** when Tailwind cannot express the style — e.g., dynamic props-driven values, complex CSS selectors, pseudo-elements with computed values, or canvas/SVG overlays.

**Allowed cases:**
- Dynamic styles driven by JS props (e.g., `width: ${p => p.progress}%`)
- Complex `:nth-child`, `::before`/`::after` with dynamic content
- Wrapping third-party components that don't accept `className`
- Animation keyframes tied to runtime state

**Forbidden in styled-components:**
- Static colors — use Tailwind tokens instead
- Layout utilities (`flex`, `grid`, `gap`, `p-*`, `m-*`) — Tailwind covers these
- Replicating what a shadcn primitive already provides

**HTML → React conversion rule (mandatory):**
When converting HTML mockup to React components, any element that has an inline `style=""` attribute or a custom CSS class (non-Tailwind, non-design-token) **must** become a `styled-component`. Do NOT carry over raw `style={{}}` props or `<style>` tags from HTML — extract them into a named styled component instead.

```tsx
// ❌ from HTML — not allowed
<div style={{ position: 'relative', height: '100%' }} className="map-container">

// ✅ converted to styled-component
const MapContainer = styled.div`
  position: relative;
  height: 100%;
`
<MapContainer>
```

**Token usage inside styled-components:**
```tsx
import styled from 'styled-components'

const Bar = styled.div<{ value: number }>`
  width: ${p => p.value}%;
  background-color: var(--color-brand);   /* always use CSS vars, never hardcoded hex */
  height: var(--spacing-2);
`
```

Always pull design token CSS variables (`var(--...)`) from the active `variables.css` — never hardcode hex or arbitrary values.

---

### Dark Mode Contract
- No per-component `dark:` classes — use the global `.dark {}` cascade from `variables.css`
- Tactical theme is dark-first: design and test dark mode first
- styled-components that use `var(--...)` tokens inherit dark mode automatically — no extra handling needed

---

## Pre-Submission Checklist

- [ ] Active theme resolved from `design/design-system.md` before any UI edit
- [ ] Zero hardcoded hex colors in components
- [ ] No Tailwind default palette classes (`blue-*`, `gray-*`, etc.)
- [ ] Typography uses token classes (`text-h*`, `text-body-*`, `text-label-*`) — no `text-sm`/`text-[px]`
- [ ] Spacing uses Tailwind scale — no arbitrary values
- [ ] All CSS variables exist in `variables.css` `:root` AND `.dark`
- [ ] Dark mode renders correctly (no transparent or invisible elements)
- [ ] Composition (surfaces, borders, radius, shadow) aligned to active `DESIGN.md`
- [ ] Header/sidebar/main layout regions do not overlap
- [ ] shadcn components keep behavior/accessibility, styled with active theme token overrides
- [ ] Icons use Phosphor Web CSS only
- [ ] All scroll containers use `PerfectScrollbar` — zero `overflow-y-auto` / `ScrollArea` in output
- [ ] shadcn/ui primitives used only when requested or behavior requires it — plain HTML + Tailwind is the default
- [ ] styled-components used only for cases Tailwind cannot express — zero static hex values inside them
- [ ] All CSS vars inside styled-components reference active `variables.css` tokens (`var(--...)`)
