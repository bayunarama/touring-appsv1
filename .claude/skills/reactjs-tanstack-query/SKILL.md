---
name: reactjs-tanstack-query
description: Fetch and cache server/API data using TanStack Query. Covers useQuery, useMutation, queryKey conventions, cache invalidation, integration with dynamic-filter, infinite scroll, and optimistic updates.
---

# TanStack Query

## Skill: TanStack Query (Server State)

### Overview

TanStack Query manages all **server-side / async state** — data that originates from a backend API. It handles loading, error, caching, background refetch, and cache invalidation automatically. Do not use Zustand to store API response data.

| Decision | Use |
|----------|-----|
| Read data from API | `useQuery` |
| Create / update / delete via API | `useMutation` |
| Paginated list with "load more" | `useInfiniteQuery` |
| Trigger refetch from anywhere | `queryClient.invalidateQueries` |
| Access cache outside React | `queryClient.getQueryData` |

---

### Setup — QueryClient

Configure once at app root — `src/main.tsx`

```typescript
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,   // 5 minutes
      gcTime: 1000 * 60 * 10,     // 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>
);
```

---

### QueryKey Conventions

QueryKeys are arrays. Follow this hierarchy:

```typescript
// Resource only
['reports']

// Resource + id
['reports', reportId]

// Resource + params/filters (include all variables the query depends on)
['reports', { page, limit, status }]
['media-analytics', filters]   // filters = useResolvedFilterParams(widgetId)

// Resource + sub-resource
['reports', reportId, 'comments']
```

**Rules:**
- Always include every variable the `queryFn` depends on inside the key
- Use an object literal `{}` for filter params so key comparisons are deep-equal
- Scope invalidations to the narrowest key prefix possible

---

### queryFn — Two Valid Patterns

**Pattern A — `apiRequests` directly in hook** (preferred for most cases)

Call `apiRequests` from `api-factory.service.ts` directly inside the hook. Simpler, no extra service file needed.

```typescript
// src/features/reports/hooks/useReports.ts
import { useQuery } from '@tanstack/react-query';
import { apiRequests } from '@/services/api-factory.service';
import { API_ENDPOINTS } from '@/services/api-endpoints';

interface ReportListParams {
  page: number;
  limit: number;
  status?: string;
}

export function useReports(params: ReportListParams) {
  return useQuery({
    queryKey: ['reports', params],
    queryFn: () =>
      apiRequests.get<IReport[]>(API_ENDPOINTS.REPORT.BASE, params),
  });
}

export function useReport(id: string) {
  return useQuery({
    queryKey: ['reports', id],
    queryFn: () =>
      apiRequests.get<IReport>(`${API_ENDPOINTS.REPORT.BASE}/${id}`),
    enabled: !!id,
  });
}
```

**Pattern B — service layer** (use when the service is shared by 2+ hooks or needs non-CRUD logic)

```typescript
// src/features/reports/hooks/useReports.ts
import { useQuery } from '@tanstack/react-query';
import { reportService } from '@/features/reports/services/report.service';

export function useReports(params: ReportListParams) {
  return useQuery({
    queryKey: ['reports', params],
    queryFn: () => reportService.list(params),
  });
}
```

> Default to Pattern A. Switch to Pattern B only when the service is reused in multiple hooks or has non-trivial composition logic.

---

### useQuery — Read Data (Consume in Component)

```typescript
function ReportListPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error } = useReports({ page, limit: 20 });

  if (isLoading) return <LoadingSpinner />;
  if (isError) return <ErrorMessage message={error.message} />;

  return (
    <div>
      {data?.items.map((r) => <ReportCard key={r.id} report={r} />)}
    </div>
  );
}
```

---

### useQuery — Integration with Dynamic Filter

When a widget uses the dynamic-filter system, include the resolved filter params in the queryKey so the query refetches automatically when filters change.

```typescript
// src/features/analytics/hooks/useMediaAnalytics.ts
import { useQuery } from '@tanstack/react-query';
import { useResolvedFilterParams } from '@/modules/dynamic-filter';
import { analyticsService } from '../services/analytics.service';

export function useMediaAnalytics(widgetId: string) {
  const filters = useResolvedFilterParams(widgetId);

  return useQuery({
    queryKey: ['media-analytics', filters],
    queryFn: () => analyticsService.getMedia(filters),
    enabled: Object.keys(filters).length > 0 || true, // always run, or gate on required filter
  });
}
```

**Usage in widget:**

```typescript
function MediaAnalyticsWidget() {
  const { data, isLoading } = useMediaAnalytics('widget-media-analytics');

  return isLoading ? <Skeleton /> : <Chart data={data} />;
}
```

---

### useMutation — Write Data

```typescript
// src/features/reports/hooks/useCreateReport.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequests } from '@/services/api-factory.service';
import { API_ENDPOINTS } from '@/services/api-endpoints';
import { toast } from '@/hooks/use-toast';

export function useCreateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateReportDto) =>
      apiRequests.post<IReport, CreateReportDto>(API_ENDPOINTS.REPORT.BASE, data),
    onSuccess: () => {
      // Invalidate the list so it refetches
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast({ title: 'Report created' });
    },
    onError: (error) => {
      toast({ title: 'Failed to create report', description: error.message });
    },
  });
}
```

**Usage:**

```typescript
function CreateReportForm() {
  const { mutate, isPending } = useCreateReport();

  const handleSubmit = (data: CreateReportDto) => {
    mutate(data);
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)}>
      {/* fields */}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Creating...' : 'Create Report'}
      </Button>
    </form>
  );
}
```

---

### useMutation — Update & Delete

```typescript
export function useUpdateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateReportDto }) =>
      apiRequests.put<IReport, UpdateReportDto>(
        `${API_ENDPOINTS.REPORT.BASE}/${id}`,
        data
      ),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reports', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useDeleteReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequests.delete<void>(`${API_ENDPOINTS.REPORT.BASE}/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
```

---

### useInfiniteQuery — Infinite Scroll / Load More

```typescript
import { useInfiniteQuery } from '@tanstack/react-query';

export function useInfiniteReports(filters: Record<string, unknown>) {
  return useInfiniteQuery({
    queryKey: ['reports', 'infinite', filters],
    queryFn: ({ pageParam = 1 }) =>
      reportService.list({ page: pageParam as number, limit: 20, ...filters }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      const hasMore = lastPage.items.length === 20;
      return hasMore ? (lastPageParam as number) + 1 : undefined;
    },
  });
}
```

**Usage:**

```typescript
function InfiniteReportList() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteReports({});

  const allItems = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div>
      {allItems.map((r) => <ReportCard key={r.id} report={r} />)}
      {hasNextPage && (
        <Button onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? 'Loading...' : 'Load more'}
        </Button>
      )}
    </div>
  );
}
```

---

### Optimistic Update

Use when the UI should reflect the change immediately before the server responds.

```typescript
export function useToggleReportStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      reportService.updateStatus(id, status),
    onMutate: async ({ id, status }) => {
      // Cancel in-flight queries for this item
      await queryClient.cancelQueries({ queryKey: ['reports', id] });

      // Snapshot current value
      const previous = queryClient.getQueryData(['reports', id]);

      // Optimistically update
      queryClient.setQueryData(['reports', id], (old: Report) => ({
        ...old,
        status,
      }));

      return { previous };
    },
    onError: (_err, { id }, context) => {
      // Roll back on error
      queryClient.setQueryData(['reports', id], context?.previous);
    },
    onSettled: (_data, _err, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['reports', id] });
    },
  });
}
```

---

### File Placement

```
src/features/{domain}/hooks/
├── use{Resource}.ts           ← useQuery wrapper
├── useCreate{Resource}.ts     ← useMutation create
├── useUpdate{Resource}.ts     ← useMutation update
├── useDelete{Resource}.ts     ← useMutation delete
└── useInfinite{Resource}.ts   ← useInfiniteQuery
```

QueryClient instance: `src/lib/query-client.ts` (export a singleton for use outside React).

---

### Quick Rules

| Rule | Value |
|------|-------|
| Loading/error state | From `useQuery` — never duplicate with `useState` |
| API response storage | TanStack Query cache — never Zustand |
| QueryKey | Array; include all variables the queryFn depends on |
| Cache invalidation | Narrowest prefix; avoid `queryClient.invalidateQueries({})` |
| Filter integration | Include `useResolvedFilterParams(widgetId)` in queryKey |
| Mutation side effects | `onSuccess` / `onError` callbacks — not inside component |
| Stale time default | 5 minutes — override per query when needed |

> Rules & checklist: [references/tanstack-query-rules.md](references/tanstack-query-rules.md)
