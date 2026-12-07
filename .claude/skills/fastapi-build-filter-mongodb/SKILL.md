---
name: fastapi-build-filter-mongodb
description: Use when building MongoDB filter queries from dashboard filter DTOs — converting user-facing filter operators into MongoDB aggregation pipeline $match stages, understanding which operators are supported, and how filters integrate into existing aggregation pipelines
---

# build-filter-mongodb — MongoDB Filter Query Builder

## Overview

This skill documents the pattern for translating dashboard filter configurations into MongoDB aggregation pipeline `$match` stages. Each supported filter operator maps to one `$match` stage, and these stages are prepended to an existing aggregation pipeline so filtering happens before existing `$group`, `$project`, etc. stages.

**Core principle:** Each filter converts to exactly one `$match` stage. All filter stages are prepended to the existing aggregation pipeline. Unlike Elasticsearch, there is no deduplication or merging into an existing bool structure — each filter is an independent pipeline stage.

## When to Use

- Adding a new filter operator to a MongoDB query builder
- Debugging why a MongoDB filter doesn't produce expected results
- Understanding which filter operators are available for MongoDB dashboards
- Implementing filter support for a new MongoDB-backed data source
- Deciding whether to add a missing operator to the MongoDB builder

## Filter Object Shape

```python
{
    "field": "username",              # MongoDB field name
    "table": "",                      # ignored for MongoDB
    "fieldType": "string" | "date" | "number",
    "field_type_origin": "...",       # original DB column type
    "operator": "is" | "is one of" | "is between" | ...,
    "value": {
        "is": "value",                # for single-value operators
        "isOneOf": ["a", "b"],        # for multi-value operators
        "gte": 100, "lte": 200,       # for range operators
    }
}
```

## Pipeline Overview

```
Filters[]  →  build $match stages[]  →  prepend to existing aggregation pipeline  →  [{$match}, {$match}, {$group}, {$project}, ...]
```

The existing pipeline (parameter `query`) is expected to be a list of aggregation stages. Filter `$match` stages are inserted at the beginning so filtering occurs before any grouping or transformation.

## Supported Operator → $match Mapping

| Operator | $match Stage | Notes |
|----------|-------------|-------|
| `is` | `{"$match": {field: {"$exists": true, "$eq": value}}}` | Requires value AND existence |
| `is not` | `{"$match": {field: {"$ne": value}}}` | |
| `is one of` | `{"$match": {field: {"$in": values, "$exists": true}}}` | |
| `is not one of` | `{"$match": {field: {"$nin": values}}}` | |
| `is between` | `{"$match": {field: {"$gte": gte, "$lte": lte}}}` | Inclusive range |
| `is not between` | `{"$match": {"$or": [{field: {"$lt": gte}}, {field: {"$gt": lte}}]}}` | Values OUTSIDE the range |

## Value Requirements

A filter is silently skipped if its required value keys are missing or falsy:

| Operator | Required |
|----------|----------|
| `is`, `is not` | `value.is` must be truthy |
| `is one of`, `is not one of` | `value.isOneOf` must be truthy |
| `is between`, `is not between` | BOTH `value.gte` AND `value.lte` must be truthy |

## Unsupported Operators

The following frontend filter operators are NOT handled by the basic MongoDB builder. If needed, they must be added:

- `search` / `wildcard` — text search (could map to `$text` or `$regex`)
- `is contains` / `is not contains` — substring match (could map to `$regex`)
- `is exist` / `is not exist` — field existence check (could map to `{"$exists": true/false}`)
- `match phrase` / `multi match` — full-text search operators
- `unique values` — collapse/distinct (could map to `$group`)
- `is contain topic management` — topic expansion (requires external data fetch)
- `is contain account management` — account expansion (requires external data fetch)
- `dsl` — raw query passthrough (could append raw `$match`)

## Pipeline Assembly Pattern

```python
def build_filter_stages(filters, existing_pipeline):
    filter_stages = []

    for _filter in filters:
        stage = build_single_stage(_filter)   # → {"$match": {...}}
        if stage:
            filter_stages.append(stage)

    # Prepend filters BEFORE existing pipeline stages
    return filter_stages + existing_pipeline
```

Result:
```python
[
    {"$match": {"status": {"$eq": "active", "$exists": true}}},   # filter 1
    {"$match": {"age": {"$gte": 18, "$lte": 65}}},                # filter 2
    {"$group": {"_id": "$category", "count": {"$sum": 1}}},       # existing
    {"$project": {"category": "$_id", "count": 1}},               # existing
]
```

## Order & Pagination

The MongoDB filter builder does NOT handle order or pagination. These must be part of the existing aggregation pipeline or handled separately:

- **Order:** Add a `{"$sort": {field: 1 | -1}}` stage at the appropriate position
- **Pagination:** Add `{"$skip": offset}` and `{"$limit": size}` stages
- **Total count:** Use `$facet` to run both the data query and a `$count` in parallel

## Comparison with Other Database Types

| Aspect | MongoDB | Elasticsearch | SQL |
|--------|---------|---------------|-----|
| Output format | Pipeline of `$match` stages | `{must, filter, must_not, should}` | `(template, values_dict)` |
| Merge strategy | Prepend to pipeline | Merge & dedup into existing bool | Replace query_filter |
| Supported operators | 6 basic | 15+ | 14 |
| Nested fields | Not supported | Full nested path wrapping | Not supported |
| Date handling | Passthrough (raw values) | epoch_millis format, timezone, interval | SQL date functions |
| Text search | Not built-in | query_string, wildcard, match | LIKE / ILIKE |
| Order/Pagination | External to filter builder | In orchestrator | SQL clauses appended |

## Extending the Builder

When adding a new operator, follow this pattern for each operator:

```python
# Template for adding a new operator:
elif _filter["operator"] == "new_operator" and <required_value_check>:
    query_value = {"$match": {field_name: {<$mongo_operator>: <value>}}}
```

Common MongoDB query operators available:
- `$eq`, `$ne` — equality
- `$gt`, `$gte`, `$lt`, `$lte` — comparison
- `$in`, `$nin` — list membership
- `$regex` — pattern matching
- `$exists` — field existence
- `$text` — full-text search (requires text index)
- `$elemMatch` — array element matching

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Expecting `search` or `is contains` to work on MongoDB | These are not implemented — add them if needed using `$regex` or `$text` |
| Using `is between` with only one boundary | Both `value.gte` AND `value.lte` must be truthy — filter is silently skipped otherwise |
| Confusing with other MongoDB query builders in the same codebase | A project may have multiple MongoDB query builders for different purposes — ensure you're working on the right one |
| Expecting nested field support | The MongoDB builder does not handle nested paths — nested fields must be resolved at the query level |
| Placing `$sort` before `$match` | `$match` stages should come first to reduce the document set before sorting |
