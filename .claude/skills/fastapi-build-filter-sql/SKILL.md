---
name: fastapi-build-filter-sql
description: Use when building SQL WHERE clauses from dashboard filter DTOs for PostgreSQL and MySQL — converting filter operators into parameterized SQL templates with placeholders, handling ARRAY types, timezone replacement, ORDER BY, and LIMIT/OFFSET pagination
---

# build-filter-sql — SQL Filter Query Builder (PostgreSQL & MySQL)

## Overview

This skill documents the pattern for translating dashboard filter configurations into parameterized SQL WHERE clauses for PostgreSQL and MySQL. Each filter produces a SQL condition with placeholders (e.g., `%(param_name)s` psycopg2-style). Filters are grouped by their logical operator (AND/OR), then assembled into a `(OR_group) OR (AND_group)` template. Order and pagination are appended as raw SQL clauses.

**Core principle:** Template and values are kept separate to prevent SQL injection. Array column types use PostgreSQL's `@>` containment operator instead of `=`/`IN`. MySQL-specific operators like `ILIKE` must be adapted (MySQL uses `LOWER() LIKE LOWER()`).

## When to Use

- Adding a new filter operator to a SQL query builder for dashboard filters
- Debugging why a SQL filter produces wrong or no results
- Understanding ARRAY column type handling in PostgreSQL
- Implementing order/sort or pagination for SQL-backed dashboards
- Troubleshooting timezone replacement in dynamic SQL queries
- Working with `BETWEEN` on integer year columns (bigint-as-year pattern)

## Filter Object Shape

```python
{
    "field": "username",              # column name (REQUIRED, non-empty)
    "table": "users",                 # table name (REQUIRED — used to qualify columns)
    "fieldType": "string" | "date" | "number",
    "field_type_origin": "varchar" | "ARRAY" | "ARRAY _VARCHAR" | "ARRAY _TEXT" | "bigint" | ...,
    "operator": "is" | "is one of" | "is between" | ...,
    "value": {
        "is": "value",                # for single-value operators
        "isOneOf": ["a", "b"],        # for multi-value operators
        "gte": 100, "lte": 200,       # for range operators
        "interval": "day" | "month",  # optional — for BETWEEN with interval
    },
    "operatorField": "and" | "or",    # logical combinator between filters
    "operator_type": "and" | "or",    # routing: and→AND group, or→OR group
}
```

## Pipeline Overview

```
1. Timezone replacement     → patch AT TIME ZONE in base query
2. Filter validation        → ensure required field/table/value keys present
3. Filter → SQL translation → convert each filter to SQL conditions with placeholders
4. Logical grouping         → separate into AND-group and OR-group
5. Template assembly        → combine groups: (OR_clauses) OR (AND_clauses)
6. Order / sort             → append ORDER BY clause
7. Pagination               → append LIMIT / OFFSET clause
```

## Step 1: Timezone Replacement

Before building filters, patch timezone references in the base SQL query. Extract the timezone from the first filter that has `value.timezone`:

```sql
-- Before: AT TIME ZONE 'UTC'
-- After:  AT TIME ZONE 'Asia/Jakarta'
```

Use a simple regex replacement: `AT TIME ZONE '<old>'` → `AT TIME ZONE '<new>'` (case-insensitive).

## Step 2: Filter Validation

Every SQL filter MUST have:
- `field`: non-null, non-empty column name
- `table`: non-null table name (columns are qualified as `table.field`)
- Operator-specific value keys (see table below)

## Step 3: Operator → SQL Translation

### Standard Operators

| Operator | SQL Template | Values Dict |
|----------|-------------|-------------|
| `is` | `table.field = %(field_i)s` | `field_i`: `value.is` |
| `is not` | `table.field != %(field_i)s` | `field_i`: `value.is` |
| `is one of` | `table.field IN %(field_i)s` | `field_i`: `tuple(values)` |
| `is not one of` | `table.field NOT IN %(field_i)s` | `field_i`: `tuple(values)` |
| `greater than equals` | `table.field >= %(gte_i)s` | `gte_i`: `value.gte` |
| `less than equals` | `table.field <= %(lte_i)s` | `lte_i`: `value.lte` |
| `is between` | `table.field BETWEEN %(gte_i)s AND %(lte_i)s` | `gte_i`, `lte_i` |
| `is not between` | `table.field NOT BETWEEN %(gte_i)s AND %(lte_i)s` | `gte_i`, `lte_i` |
| `is exist` | `table.field IS NOT NULL` | (none) |
| `is not exist` | `table.field IS NULL` | (none) |
| `is contains` | `LOWER(table.field) LIKE LOWER(%(field_i)s)` | `field_i`: `%value%` |
| `search` | `LOWER(table.field) ILIKE LOWER(%(field_i)s)` | `field_i`: `%value%` |

### PostgreSQL ARRAY Column Operators

When `field_type_origin` starts with `ARRAY`:

| Operator | SQL Template | Values Dict |
|----------|-------------|-------------|
| `is` (ARRAY) | `table.field @> %(field_i)s` | `field_i`: `[value.is]` |
| `is` (ARRAY _VARCHAR) | `table.field @> %(field_i)s::varchar[]` | `field_i`: `[value.is]` |
| `is` (ARRAY _TEXT) | `table.field @> %(field_i)s::text[]` | `field_i`: `[value.is]` |
| `is one of` (ARRAY) | `table.field @> %(field_i)s` | `field_i`: `values` (flat list) |
| `is one of` (ARRAY _VARCHAR) | `table.field @> %(field_i)s::varchar[]` | `field_i`: `values` |
| `is one of` (ARRAY _TEXT) | `table.field @> %(field_i)s::text[]` | `field_i`: `values` |
| `is not one of` (ARRAY) | `NOT (table.field @> %(field_i)s)` | `field_i`: `values` |
| `is not one of` (ARRAY _VARCHAR) | `NOT (table.field @> %(field_i)s::varchar[])` | `field_i`: `values` |
| `is not one of` (ARRAY _TEXT) | `NOT (table.field @> %(field_i)s::text[])` | `field_i`: `values` |

**Key difference from standard operators:**
- `@>` (contains) instead of `=`/`IN`
- `is` values wrapped in a list: `[value.is]`
- `is one of` values stay as a flat list (not tuple)

### Bigint Year Handling for `is between`

When `field_type_origin == "bigint"` AND `fieldType == "date"`:
- Parse `value.gte` and `value.lte` with a date parser and extract only the year (`%Y`)
- This handles columns storing years as integers (e.g., `2024`) that receive date-range filter values

### `is between` with Interval

When `value.interval` is present alongside gte/lte:
```sql
table.field BETWEEN %(gte_i)s AND %(lte_i)s AND INTERVAL '1 day'
```
The interval literal is appended directly (not parameterized).

## Step 4: Logical Grouping

Filters are sorted into two groups based on `operator_type`:

```
operator_type == "or"  →  OR group
operator_type == "and" →  AND group (default)
```

## Step 5: Template Assembly

```python
# Normal path:
clauses = []
if OR_group:
    clauses.append(f"({' OR '.join(OR_group)})")
if AND_group:
    clauses.append(f"({' AND '.join(AND_group)})")

template = " OR ".join(clauses)

# Fallback (when routing fails):
template = " AND ".join(all_clauses)
```

Example result:
```sql
(users.status = %(status_0)s) OR (users.role IN %(role_1)s AND users.active = %(active_2)s)
```

## Step 6: Order

Append an `ORDER BY` clause using a format placeholder:

```python
template += " ORDER BY {orderBy}"
values["orderBy"] = "username DESC"
```

> `{orderBy}` is a format-string placeholder (not a parameterized `%(...)s` placeholder). It gets substituted separately by the query executor. This means the order column name itself is NOT parameterized — ensure it's validated/sanitized against known column names.

## Step 7: Pagination

Append `LIMIT` and `OFFSET` as a single inline value:

```python
template += " LIMIT {LIMIT}"
values["LIMIT"] = "20 OFFSET 40"    # size=20, page=3 → offset=(3-1)*20
```

Enable a `usePagination` flag so the query executor knows to handle the `{LIMIT}` placeholder.

## Value Validation Rules

| Operator Category | Required `value` Keys |
|-------------------|----------------------|
| `is`, `is not`, `match phrase`, `multi match`, `is contains`, `search`, `wildcard` | `value.is` (non-null) |
| `is one of`, `is not one of` | `value.isOneOf` (non-empty list) |
| `greater than equals` | `value.gte` (non-null) |
| `less than equals` | `value.lte` (non-null) |
| `is between`, `is not between` | BOTH `value.gte` AND `value.lte` |
| `is exist`, `is not exist` | field only — no value required |

## Complete Example

Input filters:
```python
[
    {"field": "status", "table": "orders", "fieldType": "string",
     "operator": "is", "value": {"is": "active"}},
    {"field": "tags", "table": "orders", "field_type_origin": "ARRAY _VARCHAR",
     "operator": "is one of", "value": {"isOneOf": ["urgent", "vip"]}},
]
```

Output:
```python
template = "(orders.status = %(status_0)s) AND (orders.tags @> %(tags_1)s::varchar[])"
values = {
    "status_0": "active",
    "tags_1": ["urgent", "vip"]
}
```

After order & pagination:
```python
template = "(orders.status = %(status_0)s) AND (orders.tags @> %(tags_1)s::varchar[]) ORDER BY {orderBy} LIMIT {LIMIT}"
values = {
    "status_0": "active",
    "tags_1": ["urgent", "vip"],
    "orderBy": "created_at DESC",
    "LIMIT": "20 OFFSET 0"
}
```

## PostgreSQL vs MySQL Considerations

| Feature | PostgreSQL | MySQL |
|---------|-----------|-------|
| `ILIKE` | Supported natively | Use `LOWER() LIKE LOWER()` instead |
| Array types (`@>`) | Supported | Not supported — avoid ARRAY operators |
| `::type` casts | Supported | Not supported — avoid cast syntax |
| Parameter style | `%(name)s` (psycopg2) | `%(name)s` (mysql-connector) |

## Multi-Field Filter Handling

When `operatorField` is set and `field` is a list:
- Use `field[0]` as primary
- Duplicate the filter for each additional field
- Each copy inherits `operator_type` from `operatorField`

This allows a single frontend filter to generate multiple SQL conditions across different columns.

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Forgetting `table` on a filter | SQL filters REQUIRE `table` — raise validation error |
| Using `is one of` with empty list | `value.isOneOf` must be non-empty — raise validation error |
| Using `ILIKE` on MySQL | MySQL doesn't support `ILIKE` — use `LOWER(col) LIKE LOWER(val)` |
| Confusing `{orderBy}` (format) with `%(orderBy)s` (parameter) | Order/pagination use format placeholders — they're substituted separately |
| ARRAY `is one of` with tuple instead of list | For `@>`, values must be a flat list (not a tuple like `IN`) |
| `is` on ARRAY column without wrapping in list | `@>` needs an array — wrap single value: `[value.is]` |
| Forgetting PostgreSQL-specific features on MySQL | Check `field_type_origin` for ARRAY/ARRAY_* before using `@>` / casts |
