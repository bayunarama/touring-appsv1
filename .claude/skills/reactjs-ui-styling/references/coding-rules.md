# Coding Rules

---

## Allowed

### Styling Priority Order

Apply styles in this exact priority — do not skip:

```
1. shadcn primitive          ← always start here; never replace with a plain div/span
2. Tailwind override classes ← only to align the primitive to active DESIGN.md tokens
3. styled-components         ← only when Tailwind cannot handle the override
4. ❌ Inline styles          ← FORBIDDEN (see exception below)
```

**Key rule:** Tailwind is for *overriding* shadcn defaults to match design tokens — not for building components from scratch. If a shadcn primitive exists, use it and override as needed.

### Token Usage

| #   | Rule |
| --- | ---- |
| ✅  | Use Tailwind utility classes that map to design tokens (e.g. `bg-primary-500`, `text-h4`, ``, `p-4`) |
| ✅  | Use semantic token classes for surface, text, and border (e.g. `bg-background`, `text-foreground`, `border-border`) |
| ✅  | Use palette scale classes for brand and state colors (e.g. `bg-primary-500`, `text-error-500`, `bg-warning-50`) |
| ✅  | Use `cn()` from `@/lib/utils` for conditional and merged class names |
| ✅  | Use the `.dark {}` override mechanism already defined in `variables.css` — do not fork dark mode styles per-component |
| ✅  | Enforce `DESIGN.md` composition on every surface (background + border + radius + shadow + spacing + semantic text) |

### styled-components (Fallback Only)

Use `styled-components` **only** when Tailwind cannot handle the style:

| ✅ Use when…                                      | ❌ Do NOT use when…                      |
| ------------------------------------------------- | ---------------------------------------- |
| Complex `@keyframes` animations                   | Basic layout, color, spacing             |
| `clip-path`, `mask`, `filter` with dynamic values | Conditional classes (use `cn()` instead) |
| `::before` / `::after` with dynamic content       | Static styles Tailwind covers            |
| Third-party overrides requiring CSS specificity   | Anything expressible with Tailwind       |

Rules when using `styled-components`:

- Place at the **bottom** of the file or in a co-located `*.styles.ts` file
- Name descriptively: `StyledCard`, `AnimatedBar`, `OverlayBackdrop`
- Never use `style={{}}` prop on styled-components

### Project Component Structure

| #   | Rule |
| --- | ---- |
| ✅  | **MANDATORY:** Check `src/components/ui/` for existing UI primitives before creating any new component |
| ✅  | Place UI primitives in `components/ui/` — single primitive, no domain logic |
| ✅  | Place shared components in `components/common/` — reusable cross-feature, no direct API calls |
| ✅  | Place feature UI + logic in `features/{feature}/` — named `{Name}Feature.tsx`; owns store, state, fetch, and all sub-components |
| ✅  | Place feature sub-components (cards, sections, etc.) inside `features/{feature}/` subfolders (e.g. `features/{feature}/cards/`) |
| ✅  | Place layout shells in `components/layouts/` — `AppLayout`, `AppSidebar`, `AppHeader`, `AppFooter` |
| ✅  | Place pages in `pages/{feature}/` — named `{Name}Page.tsx`; contains **only** a single `<{Name}Feature />` render, nothing else |
| ✅  | Accept a `className?: string` prop on every component and forward it via `cn()` for composability |
| ✅  | Import direction is one-way only: `pages → features → common → ui` |

### Token Conflict Resolution (inside `apps/`)

| #   | Rule |
| --- | ---- |
| ✅  | When a divergent value is found in `apps/`, identify the correct token from `variables.css` and replace it |
| ✅  | Use the token quick-reference table in `SKILL.md` to resolve common hex → class mappings |
| ✅  | After replacement, verify the visual result matches the original design intent |

---

## Forbidden

### Hard-Coded Values

| #   | Rule |
| --- | ---- |
| ❌  | Do not use raw hex colors — never `bg-[#0d5eba]` or `style={{ color: '#5b5d63' }}` |
| ❌  | Do not use arbitrary Tailwind pixel values when a token covers the case — never `text-[14px]`, `p-[16px]`, `rounded-[8px]` |
| ❌  | Do not use arbitrary rem values when a spacing or typography token exists |
| ❌  | Do not use Tailwind's default color palette (`blue-500`, `red-400`, `gray-200`, etc.) — use the active theme's token palette instead |
| ❌  | Do not override `--base-*` CSS variables inside component files or style blocks |
| ❌  | Do not REMOVE or reduce any existing CSS variable from `variables.css` or `theme.css` — only additive changes are allowed |

### Component Structure Violations

| #   | Rule |
| --- | ---- |
| ❌  | Do not make API calls inside UI primitives or shared components — data fetching belongs in features |
| ❌  | Do not put any UI, logic, or state inside a `pages/` file — pages render one `<{Name}Feature />` and nothing else |
| ❌  | Do not put feature sub-components (cards, sections) directly inside `pages/` — they belong in `features/{feature}/` |
| ❌  | Do not place layout grid code inside a feature — layout belongs in `components/layouts/` |
| ❌  | UI primitives must NOT import from `components/common/` or `modules/` |
| ❌  | Shared components must NOT import from `modules/` |
| ❌  | Do not use raw `<button>`, `<input>`, `<span>` in shared/module code if a UI primitive exists for it |

### Styling Anti-Patterns

| #   | Rule |
| --- | ---- |
| ❌  | **`style={{...}}` is FORBIDDEN** — no inline styles, no exceptions; use Tailwind or styled-components |
| ❌  | Do not build a component purely from Tailwind classes when a shadcn primitive covers it — shadcn first, Tailwind for overrides only |
| ❌  | Do not use `styled-components` for anything Tailwind can handle |
| ❌  | Do not use `@apply` inside component files — only allowed in `components.css` via `@utility` |
| ❌  | Do not write inline `<style>` blocks inside React components |
| ❌  | Do not add custom Tailwind classes that duplicate an existing token alias |
| ❌  | Do not use `!important` anywhere in component styles |
| ❌  | Do not create a separate dark mode class per component — use the global `.dark {}` cascade |
| ❌  | Do not keep default shadcn surface appearance on primary card/sidebar/panel wrappers when `DESIGN.md` defines explicit composition |

### Cross-Theme / Cross-Platform Violations

| #   | Rule |
| --- | ---- |
| ❌  | Do not use Fusion tokens when the active theme is Tactical (or vice versa) |
| ❌  | Do not use web tokens for mobile tasks, or mobile tokens for web tasks |
| ❌  | Do not hardcode a theme name in component code — always resolve from `design/design-system.md` Active Config |

### Token Conflict Resolution Violations

| #   | Rule |
| --- | ---- |
| ❌  | Do not leave arbitrary values in `apps/` components even if they "look correct" — if there is a token, use it |
| ❌  | Do not resolve a conflict by adding a new CSS variable locally in a component — fix it in `variables.css` + `theme.css` |

### Composition Conflict Resolution Violations

| #   | Rule |
| --- | ---- |
| ❌  | Do not treat token correctness as done when component composition still diverges from `DESIGN.md` |
| ❌  | Do not skip card/sidebar/panel composition audit on touched layout and page files |
| ❌  | Do not leave mixed recipes (default primitive + partial theme override) on primary surfaces |
