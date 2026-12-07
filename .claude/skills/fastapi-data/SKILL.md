---
name: data
description: "be-python fastapi service & data layer: BaseMongoRepository pattern, MongoDB + Redis access, mongo_query_builder, change_field_id, async/threading. Use when creating services, querying MongoDB, or implementing business logic."
---

# data — Service & Data Layer (be-python)

## Use this skill when

- Creating a new service for a new domain/module
- Adding, modifying, or deleting business logic in an existing service
- Querying MongoDB (filters, aggregations, CRUD)
- Using Redis (caching, session storage, rate limiting)
- Translating a `FindDTO` into a MongoDB query via `mongo_query_builder`
- Handling `_id` ↔ `id` field conversion

## Patterns (do this)

| Pattern | Example |
| --- | --- |
| Inherit `BaseMongoRepository` | `class User(BaseMongoRepository): ...` |
| Use `Services` factory for clients | `self.mongo = Services.mongo()`, `redis = Services.redis()` |
| Get collection via `self.get_collection()` | `self.collection = self.get_collection(settings.MONGO_COLLECTION_USER)` |
| Build queries with `mongo_query_builder()` | `query = mongo_query_builder(dto, text_type="username,fullname,email")` |
| Convert `_id` → `id` on reads | `data["id"] = data.pop("_id")` or `change_field_id(data)` |
| Paginate with `.skip().limit()` | `.skip((dto.page - 1) * dto.size).limit(dto.size)` |
| Sort with `.sort()` | `.sort(dto.orderBy, -1 if dto.order.lower() == "desc" else 1)` |
| Count with `.count_documents()` | `self.collection_view.count_documents(query)` |
| Upsert (insert or update) | `self.collection.update_one({"_id": _id}, {"$set": data}, upsert=True)` |
| Use views for read queries | `self.collection_view = self.get_collection(f"v_{settings.MONGO_COLLECTION_USER}")` |
| Mask PII in service output | `data["password"] = "##########"` |
| `loguru.logger` only | `from loguru import logger` |
| Raise exceptions on failure | Router catches and wraps in `BaseResponseFailed` |

## Anti-patterns (don't do this)

| Anti-pattern | Use instead |
| --- | --- |
| Ad-hoc `pymongo.MongoClient()` inside service | `Services.mongo()` (singleton via `util.mongo.MongoService`) |
| `redis.Redis()` ad-hoc | `Services.redis()` / `Services.a_redis()` |
| Hardcoded collection names | `settings.MONGO_COLLECTION_*` |
| Returning `_id` field in API responses | Always convert to `id` before returning |
| Leaving password hashes in returned data | `data["password"] = "##########"` |
| `return BaseResponse(...)` from service | Service returns plain data; router wraps |
| DB call directly in `router/` | All DB access in `service/` |
| Business logic in `router/` | Belongs in `service/` |
| `except: return None` | Re-raise or propagate |
| `print(...)` for logging | `loguru.logger` |
| `time.sleep()` in async handler | `await asyncio.sleep()` |
| Logging passwords / tokens | Never |

---

## Overview

This skill outlines the conventions for the service and data access layers in the be-python FastAPI template. It focuses on the repository pattern implemented via `BaseMongoRepository`, interaction with MongoDB (via PyMongo) and Redis, and the overall structure of business logic.

## Key Files and Components

- **`service/__init__.py`**: Defines `BaseMongoRepository`, `Services` factory (`mongo()`, `redis()`, `a_redis()`, `new_redis()`), `change_field_id()`, `change_fields()`.
- **`util/mongo.py`**: `MongoService` — singleton wrapper around `pymongo.MongoClient`. Reads `MONGO_URI`/`MONGO_DB` from settings.
- **`util/redis.py`**: `RedisService`, `AsyncRedisService`, `NewRedisService` — singleton wrappers around Redis sync/async clients.
- **`util/helper.py`**: `mongo_query_builder()` for translating `FindDTO` → MongoDB filter dict, `encrypt()`, `censor_email()`, `get_md5()`, `router_param_builder()`, `is_include_schema()`.
- **`config/base.py`**: `BaseSetting` — `MONGO_URI`, `MONGO_DB`, collection name fields.

## BaseMongoRepository

The base class all services inherit from. Provides:

- `get_collection(collection_name, db="")` — Returns a MongoDB collection.
- `get_collection_by_db(db, collection_name)` — Explicit DB selection.
- `get_database(collection_name)` — Returns the database for a collection.

## Services Factory

| Method | Returns | Use Case |
|--------|---------|----------|
| `Services.mongo()` | `MongoService` (sync PyMongo client) | Standard CRUD operations |
| `Services.redis()` | `RedisService` (sync) | Caching, session storage |
| `Services.a_redis()` | `AsyncRedisService` | Async Redis in `async def` handlers |
| `Services.new_redis(db=None)` | `NewRedisService` | Separate Redis DB connection |

## Field Conversion: `_id` ↔ `id`

MongoDB uses `_id` as the primary key field. API responses must use `id`:

```python
# Single document
data["id"] = data.pop("_id")

# List of documents
for datum in data:
    datum["id"] = datum.pop("_id")

# Helper function
from service import change_field_id
result = change_field_id(data)
```

## mongo_query_builder

Translates `FindDTO` into a MongoDB filter dictionary:

```python
from util.helper import mongo_query_builder

query = mongo_query_builder(
    dto,
    text_type="username,fullname,email",  # fields for text search
    additional_ignore="online"            # fields to ignore in search
)
```

The builder handles:
- `search` + `search_by` → `$or` with `$regex` (case-insensitive) on specified text fields
- `searchIgnoreSpecial` → strips special characters from search term
- `operator` → `and`/`or` combination mode
- `filters` → translates `FindDTO.filters` list into field-level conditions
- Date range filtering on date-type fields

## Example: A `UserService`

```python
from service import BaseMongoRepository, Services, change_field_id
from config.base import settings
from util.helper import mongo_query_builder, censor_email, encrypt, get_md5
from loguru import logger
from datetime import datetime

class User(BaseMongoRepository):
    def __init__(self):
        super().__init__()
        self.mongo = Services.mongo()
        self.collection = self.get_collection(settings.MONGO_COLLECTION_USER)
        self.collection_view = self.get_collection(f"v_{settings.MONGO_COLLECTION_USER}")

    def add(self, dto):
        _id = get_md5(f"{dto.email}-{dto.phone}")
        data = self.get_by_id(_id)
        if not data:
            data = dto.dict()
            data["createdAt"] = datetime.now()
            return self.add_or_update_process(data, _id)
        else:
            raise Exception("User already exist!")

    def get_by_id(self, _id):
        data = self.collection.find_one({"_id": _id})
        if data:
            data["email"] = censor_email(data["email"])
            data["password"] = "##########"
            data["id"] = data.pop("_id")
            return data
        return {}

    def get_all(self, dto):
        query = mongo_query_builder(dto, text_type="username,fullname,email")
        data = (
            self.collection_view.find(query)
            .skip((dto.page - 1) * dto.size)
            .limit(dto.size)
            .sort(dto.orderBy, -1 if dto.order.lower() == "desc" else 1)
        )
        data = list(data)
        for datum in data:
            datum["id"] = datum.pop("_id")
        return data, self.collection_view.count_documents(query)

    def delete(self, _id):
        self.collection.delete_one({"_id": _id})
        return f"{_id} has been deleted."
```

## Using Redis

```python
from service import Services

# Sync Redis
redis = Services.redis()
redis.setex("session:123", 3600, "token_value")
value = redis.get("session:123")

# Async Redis (inside async def handlers)
a_redis = Services.a_redis()
await a_redis.setex("session:123", 3600, "token_value")
```

## Checklist: Creating a New Service

1. Create `service/<module>.py`.
2. Define a class `<Module>` that inherits from `BaseMongoRepository`.
3. In `__init__`, call `super().__init__()` and assign collections via `self.get_collection(settings.MONGO_COLLECTION_*)`.
4. Implement business logic methods (`add`, `update`, `delete`, `get_by_id`, `get_all`, etc.).
5. Use `mongo_query_builder()` for `get_all` list queries.
6. Always convert `_id` → `id` before returning data from the service.
7. Mask sensitive fields (passwords → `"##########"`, emails → `censor_email()`).
8. Add collection name env key to `.env` / `config/base.py` (`MONGO_COLLECTION_<MODULE>`).

---

> Detailed rules, full forbidden-pattern matrix, DB access constraints, async/threading guidance, and pagination requirements: [references/data-rules.md](references/data-rules.md)
