# UI Styling Checklist

---

## Pre-Execution Validator

> Run this checklist **before writing any FE code**. All items must be checked. Any failure = task blocked.

### Step 1 — Resolve Active Design System

- [ ] Read `design/design-system.md` → confirm `platform` and `theme` from Active Config
- [ ] Locate the active theme folder: `design/[platform]/[theme]/`
- [ ] Confirm the folder exists (not just `.gitkeep`)
- [ ] If folder is missing → **STOP**, notify user to initialize the theme first

### Step 2 — Load Required Design Files

- [ ] `DESIGN.md` → read fully (token chain, decision rules, forbidden patterns)
- [ ] `variable.css` → read to understand semantic tokens and dark mode overrides
- [ ] `tailwind.css` → read to understand Tailwind class mapping

> If any file is empty or missing, load what's available and note the gap.

### Step 3 — Confirm Theme Behavior (from `DESIGN.md`)

- [ ] **Default mode** (dark-first or light-first) — drives `<html class="dark">` or not
- [ ] **Font** — verify the Google Fonts link in `index.html` matches
- [ ] **Neutral scale direction** — standard (50=lightest) or inverted (50=darkest, as in Tactical)
- [ ] **Available palette groups** — list of palettes this theme defines
- [ ] **Forbidden palette groups** — palettes from a different theme must not be referenced
- [ ] Tailwind default palette (`blue-*`, `gray-*`, etc.) is NEVER allowed
- [ ] Tokens from a different theme are NEVER mixed into the active theme

### Step 4 — Forbidden Pattern Pre-Check

- [ ] No hardcoded hex values (`#ffffff`, `rgb(...)`, `hsl(...)`)
- [ ] No arbitrary Tailwind values (`bg-[#2EB3E8]`, `p-[16px]`, `text-[14px]`)
- [ ] No Tailwind default palette classes (`bg-blue-500`, `text-gray-900`)
- [ ] No `font-family` hardcoded inside component files
- [ ] No direct CSS variable reference in `className` (`bg-[var(--base-neutral-100)]`)
- [ ] No mobile tokens used in web tasks (and vice versa)
- [ ] No tokens from a different theme
- [ ] Composition map extracted from `DESIGN.md` for card/sidebar/panel/form/table

---

## Post-Implementation Verification

### Token Compliance
- [ ] Every color maps to a token class — zero raw hex values
- [ ] Every spacing value maps to a token spacing step
- [ ] Every font size maps to a token text class (`text-display`, `text-h1`–`text-h6`, `text-body-lg`, `text-label-md`, `text-label-sm`)
- [ ] No Tailwind default palette classes used

### Composition Compliance (CRITICAL)
- [ ] Card surfaces match `DESIGN.md` composition recipe
- [ ] Sidebar/panel surfaces match `DESIGN.md` composition recipe
- [ ] Dialog/form/table wrappers use semantic surface/border/text composition from `DESIGN.md`
- [ ] No primary surface remains in default primitive look when `DESIGN.md` defines explicit pattern

### Project Component Structure
- [ ] Checked `src/components/ui/` for existing UI primitives before building
- [ ] Component placed in correct folder: `ui/` → `common/` → `modules/{feature}/` → `pages/`
- [ ] UI primitives and shared components contain no API calls
- [ ] Every component exports `className?: string` forwarded through `cn()`
- [ ] No upward imports (`ui` does not import from `common` or `modules`)

### Accessibility
- [ ] Contrast ratio meets WCAG AA (4.5:1 for body text)
- [ ] All interactive elements have a visible focus state
- [ ] Icon-only buttons have ARIA labels
- [ ] Semantic HTML used throughout

### Dark Mode
- [ ] No per-component `dark:` class introduced
- [ ] All color tokens switch correctly under `.dark` without additional overrides
- [ ] (Tactical) Dark mode is the default/primary mode — design and test dark first

### Responsive
- [ ] Layout verified across defined breakpoints — see [`tailwind-responsive.md`](tailwind-responsive.md)
- [ ] No fixed-width elements that break at smaller viewports

### Styling
- [ ] No `style={{...}}` anywhere — zero inline styles
- [ ] Tailwind used for all standard styling
- [ ] `styled-components` used only where Tailwind falls short
- [ ] If `styled-components` used: placed at bottom of file or in `*.styles.ts`
- [ ] `cn()` used for all conditional or merged className expressions
- [ ] No `!important` in component tree

### Token Gap & Additive Compliance
- [ ] Every Tailwind class in `DESIGN.md`'s Decision Rules table exists in `theme.css`
- [ ] Every new CSS variable has a `.dark {}` override (unless mode-invariant)
- [ ] Every new CSS variable has a corresponding Tailwind alias in `theme.css`
- [ ] No existing CSS variable removed from `variables.css`

### shadcn/ui Wiring
- [ ] All shadcn internal variables are wired in `variables.css`
- [ ] shadcn components visually match active theme — no default blue or gray leaking
- [ ] Toggling `.dark` on `<html>` causes all shadcn components to switch correctly
- [ ] No shadcn CSS variable overrides exist inside component files

### TypeScript
- [ ] `tsc --noEmit` reports zero errors
