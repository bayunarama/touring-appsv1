# Component Templates

Code templates per layer in the component hierarchy. Always follow token rules from the active `DESIGN.md` — classes in these examples are illustrative only.

---

## Todo Checklist Template

When starting any UI task, create a `TodoWrite` checklist **before writing code**. One todo per meaningful unit of work. Update status in real time — never batch-complete.

```
[ ] Resolve active theme (design/design-system.md → DESIGN.md)
[ ] <Layer>/<ComponentName> — scaffold structure
[ ] <Layer>/<ComponentName> — apply token classes
[ ] <Layer>/<ComponentName> — dark mode check
[ ] <Layer>/<ComponentName> — responsive / mobile layout
[ ] Verify: Pre-Submission Checklist
```

Layer prefix guide:

| Layer | Prefix |
|---|---|
| `components/ui/` | `UI /` |
| `components/common/` | `Common /` |
| `modules/{feature}/` | `Module /` |
| `components/layouts/` | `Layout /` |
| `pages/` | `Page /` |

Example for a feature with sidebar + table + filter bar:

```
[ ] Resolve active theme
[ ] Layout / DashboardLayout — verify shell regions
[ ] UI / Badge — add `status` variant
[ ] Common / FilterBar — scaffold + token wiring
[ ] Module / OrderTable — scaffold + column definitions
[ ] Module / OrderTable — row styling + status badge
[ ] Module / OrderTable — empty state
[ ] Page / OrderListPage — assemble layout + modules
[ ] Route — load skill reactjs-routing → register in src/routes/main.routes.tsx
[ ] Verify: Pre-Submission Checklist
```

---

## UI Primitive (`components/ui/`)

Map to a single shadcn/ui Radix primitive when behavior/accessibility is useful. Style only with tokens. Keep `className` last in `cn()` so overrides win.

**Check first:** `ls src/components/ui/` — reuse or extend before creating.

File naming reference:

| UI Element | File Name |
|---|---|
| Button | `Button.tsx` |
| Text input | `Input.tsx` |
| Textarea | `Textarea.tsx` |
| Badge/Tag | `Badge.tsx` |
| Select/Dropdown | `Select.tsx` |

```tsx
// components/ui/{ComponentName}.tsx
import { cn } from '@/utils/cn';

interface {ComponentName}Props {
  className?: string;
}

export const {ComponentName} = ({ className, ...props }: {ComponentName}Props) => {
  return (
    <element className={cn('base-token-classes', className)} {...props} />
  );
};
```

**Export checklist:** Named export · `className?: string` via `cn()` · No business logic / API calls / state management · No imports from `components/common/` or `modules/`

---

## Surface Composition Guardrail (MANDATORY)

For any component that creates a visual surface (card/panel/sidebar/dialog/table wrapper):

- Do NOT rely on raw/default shadcn appearance
- Explicitly apply semantic composition classes from `DESIGN.md`
- Validate: background + border + radius + shadow + spacing + text classes all match the pattern

Example Tactical card baseline (only when active `DESIGN.md` is Tactical):
`bg-card border border-border-primary p-5`

Example Tactical sidebar/panel baseline:
`bg-sidebar border-r border-border-primary`

---

## Shared Component (`components/common/`)

Reusable across the whole app. No domain logic, no API calls. Compose from UI primitives only — never import from `modules/`.

```tsx
// components/common/form-field-group.tsx
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";

export function FormFieldGroup({ id, label, placeholder, error, className }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-label-md font-medium text-font-primary">{label}</Label>
      <Input id={id} placeholder={placeholder}
        className={cn(error && "border-error focus-visible:ring-error")} />
      {error && <p className="text-label-sm text-error">{error}</p>}
    </div>
  );
}
```

---

## Feature Module (`modules/{feature}/`)

Feature-scoped. May hold own store, state, and fetch logic. Composes shared components and UI primitives.

```tsx
// modules/product/ProductCard.tsx
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/utils/cn";

export function ProductCard({ name, price, stock, imageUrl, onAddToCart, className }) {
  return (
    <div className={cn(
      "flex flex-col gap-3 border border-border-primary bg-card p-4",
      className,
    )}>
      <img src={imageUrl} alt={name} className="aspect-square w-full object-cover" />
      <p className="text-label-md font-semibold text-font-primary">{name}</p>
      <p className="text-h6 font-bold text-primary">Rp {price.toLocaleString("id-ID")}</p>
      <Button onClick={onAddToCart} disabled={stock === 0} className="w-full">Add to Cart</Button>
    </div>
  );
}
```

---

## Layout Shell (`components/layouts/`)

Defines app shell structure. Accepts `React.ReactNode` props, not data props.

```tsx
// components/layouts/DashboardLayout.tsx
export function DashboardLayout({ sidebar, header, children }) {
  return (
    <div className="flex h-screen w-full bg-background-primary">
      <aside className="hidden md:flex w-60 flex-col border-r border-border-primary bg-sidebar shrink-0">
        {sidebar}
      </aside>
      <div className="flex flex-col flex-1 overflow-hidden">
        <header className="h-14 shrink-0 border-b border-border-primary bg-sidebar flex items-center px-6">
          {header}
        </header>
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  );
}
```

> **Scrollbar UX (mandatory):** Every bounded scroll region must use `PerfectScrollArea` from `@/components/wrappers/PerfectScrollArea`.

See [`tailwind-responsive.md`](tailwind-responsive.md) for responsive layout patterns.

---

## Page (`pages/`)

Owns route-level composition. Assembles layout shells and feature modules, passing data down as props.

```tsx
// pages/products/ProductListPage.tsx
export default function ProductListPage() {
  const products = useProducts(); // data fetching at page level only
  return (
    <DashboardLayout sidebar={<AppSidebar />} header={<AppHeader title="Products" />}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.map((p) => <ProductCard key={p.id} {...p} />)}
      </div>
    </DashboardLayout>
  );
}
```
