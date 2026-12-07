# Data & Performance Rules

The absolute baseline rules for data access, performance, and async behavior.

---

## 3. Data, Safety & Performance

### DB Access Rules

Routers are STRICTLY FORBIDDEN from calling MongoDB/Redis clients directly. All DB access lives in `service/`.

### MongoDB Conventions

- Inherit `service.BaseMongoRepository` for collection-backed services.
- Use `Services.mongo()` (sync) — never construct ad-hoc `pymongo.MongoClient()` instances.
- Collection names are env-driven via `settings.MONGO_COLLECTION_*` — never hardcode.
- Use `self.get_collection(collection_name)` to resolve collections.
- Views are prefixed with `v_`: `self.get_collection(f"v_{settings.MONGO_COLLECTION_USER}")`.

### _id ↔ id Field Conversion

MongoDB uses `_id`; API responses must use `id`:

| Approach | When to Use |
|----------|-------------|
| `data["id"] = data.pop("_id")` | Single document reads |
| `for datum in data: datum["id"] = datum.pop("_id")` | List queries |
| `change_field_id(data)` | Batch conversion with field mapping |

Never return `_id` to API consumers.

### mongo_query_builder Conventions

- `text_type` parameter specifies which fields to search with `$regex` when `search` is provided.
- `additional_ignore` specifies fields to exclude from search (e.g. `"online"`).
- The builder returns a MongoDB filter dict compatible with `collection.find(query)`.
- Sort direction: `-1 if dto.order.lower() == "desc" else 1`.

### Pagination & Metadata

- Paginated/list endpoints MUST populate `metaData.pagination` via `Pagination.count_total_pages(dto.size, count)`.
- Always set `execution_time` in both success and failure envelopes.
- Return `(data, count)` tuple from `get_all()` — the router constructs the `Pagination` object.

### Async & Threading

- `main.py` configures a `ThreadPoolExecutor` as the event loop's default executor via `loop.set_default_executor(threadpool)`.
- If an endpoint is `async` and you must call blocking code, use `await asyncio.to_thread(...)`.
- Do not introduce long CPU-bound loops in request handlers.

---

## Forbidden Patterns

| Pattern | Use Instead |
|---------|-------------|
| Ad-hoc `pymongo.MongoClient()` inside service | `Services.mongo()` (singleton) |
| `redis.Redis()` ad-hoc | `Services.redis()` / `Services.a_redis()` |
| Hardcoded collection names | `settings.MONGO_COLLECTION_*` |
| Returning `_id` in API responses | Always convert to `id` |
| Leaving password hashes in returned data | `data["password"] = "##########"` |
| `return BaseResponse(...)` from service | Service returns plain data; router wraps |
| DB call directly in `router/` | All DB access in `service/` |
| Business logic in `router/` | Belongs in `service/` |
| `except: return None` | Re-raise or propagate |
| `print(...)` for logging | `loguru.logger` |
| `time.sleep()` in async handler | `await asyncio.sleep()` |
| Long CPU loop in request handler | `asyncio.to_thread` or background queue |
| Logging passwords / tokens | Never |
