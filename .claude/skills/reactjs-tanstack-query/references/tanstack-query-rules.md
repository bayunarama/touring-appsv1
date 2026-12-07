# TanStack Query — Rules & Constraints

## Allowed

### Query Setup

| # | Rule |
|---|------|
| ✅ | Configure `QueryClient` once at app root inside `QueryClientProvider` |
| ✅ | Set global `staleTime` and `gcTime` defaults in `QueryClient` config |
| ✅ | Export a singleton `queryClient` from `src/lib/query-client.ts` for use outside React |
| ✅ | Wrap each resource's query logic in a dedicated custom hook (e.g. `useReports`) |
| ✅ | Place query hooks under `src/features/{domain}/hooks/` |

### QueryKey

| # | Rule |
|---|------|
| ✅ | Always use array queryKeys — single string keys are forbidden |
| ✅ | Include every variable the `queryFn` depends on inside the key |
| ✅ | Use an object literal `{}` for filter/param groups so TanStack can deep-compare |
| ✅ | Include `useResolvedFilterParams(widgetId)` in the queryKey when a widget uses dynamic-filter |

### Mutations

| # | Rule |
|---|------|
| ✅ | Use `useMutation` for all create / update / delete operations |
| ✅ | Invalidate queries in `onSuccess` — not in component event handlers |
| ✅ | Use `onError` to display error toasts and roll back optimistic updates |
| ✅ | Use `onMutate` + `onSettled` for optimistic updates — always cancel in-flight queries first |

### Cache Invalidation

| # | Rule |
|---|------|
| ✅ | Invalidate by the narrowest queryKey prefix possible |
| ✅ | After creating an item, invalidate the list key `['resource']` |
| ✅ | After updating an item, invalidate both `['resource', id]` and `['resource']` |

---

## Forbidden

| # | Rule |
|---|------|
| ❌ | Do not store API response data in Zustand — use TanStack Query cache |
| ❌ | Do not manage `isLoading` / `isError` with `useState` alongside `useQuery` |
| ❌ | Do not call `queryClient.invalidateQueries({})` (no key) — it flushes the entire cache |
| ❌ | Do not put mutation side effects (invalidation, toast) inside the component — use callbacks |
| ❌ | Do not skip the queryKey variable when the `queryFn` depends on a param |
| ❌ | Do not fetch data in `useEffect` + `useState` when `useQuery` covers the same use case |
| ❌ | Do not use `enabled: false` to block a query permanently — gate on a meaningful condition |

---

## Verification

Code is considered complete when **all** of the following are true:

### useQuery

- [ ] QueryKey is an array and includes all variables the queryFn uses
- [ ] `isLoading` and `isError` are handled in the component (skeleton, error message)
- [ ] No `useState` duplicates the loading/error/data state
- [ ] Filter params are included in queryKey when dynamic-filter is active

### useMutation

- [ ] `onSuccess` calls `queryClient.invalidateQueries` with the correct key prefix
- [ ] `onError` shows user-facing feedback (toast or inline message)
- [ ] `isPending` is used to disable the submit button
- [ ] Side effects are in mutation callbacks, not in component handlers

### useInfiniteQuery

- [ ] `initialPageParam` is set
- [ ] `getNextPageParam` returns `undefined` when there are no more pages
- [ ] Results are flattened with `pages.flatMap(p => p.items)`

### General

- [ ] `QueryClientProvider` wraps the app at root
- [ ] Default `staleTime` and `gcTime` are configured
- [ ] No API response data is stored in Zustand
