---
name: fastapi-database-init
description: "Teach agents how to replicate the MongoDB connection pattern (util/mongo.py + service/__init__.py + config/base.py) for other database types: PostgreSQL, Elasticsearch, etc. Use when the user asks to add a new database type to a be-python FastAPI project."
---

# database-init — Add a New Database Type (be-python)

## Use this skill when

- User asks to add PostgreSQL, Elasticsearch, or any non-MongoDB database to a be-python project
- User wants to connect to an additional database alongside MongoDB
- User asks "how do I connect to Postgres/Elastic/etc. in this boilerplate?"
- Scaffolding a new database client that follows the boilerplate's singleton + repository pattern

## Patterns (do this)

| Pattern | Example (PostgreSQL) |
| --- | --- |
| Singleton connection in `util/<db>.py` | `class PostgresService` with `__new__` + `instance = None` |
| Env vars in `config/base.py` with types | `<DB>_URI: str`, `<DB>_NAME: str` |
| Env vars mirrored in `.env` | `POSTGRES_URI="postgresql://..."` |
| Base repository in `service/__init__.py` | `class BasePostgresRepository` |
| Factory method in `Services` class | `@staticmethod def postgres()` |
| Access connection via `settings.<DB>_*` | `settings.POSTGRES_URI` |

## Anti-patterns (don't do this)

| Anti-pattern | Use instead |
| --- | --- |
| Ad-hoc client creation in service/route | Singleton via `Services.<db>()` |
| Hardcoded connection string | `settings.<DB>_URI` from `.env` |
| New env var without `config/base.py` entry | Always add typed field in `BaseSetting` |
| New env var without `.env` entry | Always mirror both files |
| Skipping the `Services` factory method | Every DB gets a `@staticmethod` in `Services` |
| Mixing sync/async inconsistently | Pick one pattern: sync singleton or async pool |
| Creating DB client in `__init__` of repo | Delegate to `Services.<db>()` factory |

---

## Overview

The be-python boilerplate uses a consistent **three-file pattern** for every database connection. This skill teaches how to replicate that pattern for any new database type — PostgreSQL, Elasticsearch, ClickHouse, Neo4j, etc.

The three files involved:

```
config/base.py          ← env vars (connection string, db name)
util/<db>.py            ← singleton client wrapper
service/__init__.py     ← base repository + Services factory method
```

---

## Step 1: Add Env Vars to `config/base.py`

Add typed fields to the `BaseSetting` class. Follow the naming convention from the existing MongoDB pattern:

```python
# config/base.py — inside class BaseSetting(BaseSettings):

# MongoDB (existing — for reference)
MONGO_URI: str
MONGO_DB: str

# PostgreSQL (new)
POSTGRES_URI: str
POSTGRES_DB: str
```

### Env var naming convention

| Database | URI/Connection | DB/Index Name | Additional Vars |
|----------|---------------|---------------|-----------------|
| MongoDB | `MONGO_URI: str` | `MONGO_DB: str` | `MONGO_COLLECTION_*` |
| PostgreSQL | `POSTGRES_URI: str` | `POSTGRES_DB: str` | — |
| Elasticsearch | `ELASTIC_URI: str` | `ELASTIC_INDEX: str` | `ELASTIC_USER`, `ELASTIC_PASS` |
| Redis | `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | `REDIS_DB: int` | — |
| ClickHouse | `CLICKHOUSE_URI: str` | `CLICKHOUSE_DB: str` | — |

Rule of thumb:
- If the library accepts a single URI → one `{DB}_URI: str` field
- If it needs host/port/user/pass → separate fields
- Always add a database/index name field: `{DB}_NAME`, `{DB}_DB`, or `{DB}_INDEX`

### After adding to `config/base.py`, mirror in `.env`:

```env
# PostgreSQL
POSTGRES_URI="postgresql://user:pass@localhost:5432/myapp"
POSTGRES_DB="myapp"
```

---

## Step 2: Create Singleton Client in `util/<db>.py`

Follow the exact pattern from `util/mongo.py`:

### Template (sync singleton)

```python
# util/<db>.py
from config.base import settings
from <driver> import <Client>         # e.g. import psycopg2, elasticsearch


class <Db>Service:

    instance = None

    def __new__(cls, *args, **kwargs):
        if cls.instance is None:
            cls.instance = <Client>(settings.<DB>_URI)
        return cls.instance
```

### Concrete examples

#### PostgreSQL (sync — `psycopg2`)

```python
# util/postgres.py
from config.base import settings
import psycopg2
from psycopg2 import pool


class PostgresService:

    instance = None

    def __new__(cls, *args, **kwargs):
        if cls.instance is None:
            cls.instance = psycopg2.connect(settings.POSTGRES_URI)
        return cls.instance
```

#### PostgreSQL (async — `asyncpg`)

```python
# util/postgres.py
from config.base import settings
import asyncpg


class PostgresService:

    instance = None

    def __new__(cls, *args, **kwargs):
        # asyncpg needs explicit init — use a sync factory method instead
        raise NotImplementedError("Use PostgresService.init() for async setup")

    @staticmethod
    async def init():
        if PostgresService.instance is None:
            PostgresService.instance = await asyncpg.create_pool(
                settings.POSTGRES_URI,
                min_size=2,
                max_size=10,
            )
        return PostgresService.instance
```

> **Async note:** If the driver is async-only (like `asyncpg`), use a pool + `init()` factory instead of the `__new__` singleton. Document this in the service layer.

#### Elasticsearch

```python
# util/elastic.py
from config.base import settings
from elasticsearch import Elasticsearch


class ElasticService:

    instance = None

    def __new__(cls, *args, **kwargs):
        if cls.instance is None:
            cls.instance = Elasticsearch(
                settings.ELASTIC_URI,
                basic_auth=(settings.ELASTIC_USER, settings.ELASTIC_PASS),
            )
        return cls.instance
```

---

## Step 3: Add Base Repository + Factory Method to `service/__init__.py`

### 3a. Add factory method to `Services` class

```python
class Services:

    # ... existing methods (mongo, redis, etc.) ...

    @staticmethod
    def postgres():
        return PostgresService()

    @staticmethod
    def elastic():
        return ElasticService()
```

### 3b. Add import at top of `service/__init__.py`

```python
from util.postgres import PostgresService
from util.elastic import ElasticService
```

### 3c. Create Base Repository class (if needed)

Only create a base repository if the new DB has a pattern that multiple services will reuse. For MongoDB, `BaseMongoRepository` exists because many services inherit from it. For a new DB type, create it if you expect 2+ service classes to use it.

```python
# service/__init__.py

class BasePostgresRepository:
    def __init__(self):
        self.postgres = Services.postgres()

    def get_cursor(self):
        return self.postgres.cursor()

    def execute(self, query: str, params: tuple = ()):
        cursor = self.get_cursor()
        cursor.execute(query, params)
        return cursor

    def commit(self):
        self.postgres.commit()

    def rollback(self):
        self.postgres.rollback()
```

For Elasticsearch, the "repository" pattern is index-based:

```python
# service/__init__.py

class BaseElasticRepository:
    def __init__(self):
        self.elastic = Services.elastic()

    def get_index(self, index_name: str = ""):
        idx = index_name or settings.ELASTIC_INDEX
        return idx

    def search(self, index: str, query: dict):
        return self.elastic.search(index=index, body=query)

    def index_document(self, index: str, doc: dict, doc_id: str = None):
        return self.elastic.index(index=index, id=doc_id, body=doc)
```

---

## Step 4: Use in a Service Class

Once all three files are wired, create a domain service that inherits from the new base repository:

```python
# service/report.py
from service import BaseElasticRepository, Services
from config.base import settings
from loguru import logger


class Report(BaseElasticRepository):
    def __init__(self):
        super().__init__()
        self.index = self.get_index(settings.ELASTIC_INDEX)

    def search_logs(self, query: dict):
        logger.info(f"Searching index {self.index}")
        return self.search(self.index, query)
```

---

## Decision Tree: Which Pattern to Use?

```
New database type requested?
├─ MongoDB-like (document DB, single URI, collection-based)
│   → Copy util/mongo.py exactly, change class name + env var prefix
│
├─ PostgreSQL / MySQL (relational, connection-per-request or pool)
│   → util/<db>.py: singleton connection or pool
│   → Base<Db>Repository: get_cursor(), execute(), commit(), rollback()
│
├─ Elasticsearch / OpenSearch (REST-ish client, index-based)
│   → util/<db>.py: singleton Elasticsearch() client
│   → Base<Db>Repository: search(), index_document(), get_index()
│
├─ Redis-like (already exists — just add a new DB number)
│   → Use existing util/redis.py — pass db number via env var
│
└─ Graph / Vector / other
    → Follow the same 3-file pattern:
      config/base.py → util/<db>.py → service/__init__.py
```

---

## Full Checklist: Adding a New Database Type

1. Determine the env var names (follow `{DB}_{PURPOSE}` convention).
2. Add typed fields to `config/base.py` in `BaseSetting`:
   ```python
   <DB>_URI: str
   <DB>_NAME: str  # or <DB>_DB, <DB>_INDEX
   ```
3. Add entries to `.env`:
   ```env
   <DB>_URI="..."
   <DB>_NAME="..."
   ```
4. Create `util/<db>.py` — singleton class `<Db>Service` with `__new__` + `instance = None`.
5. Add import in `service/__init__.py`:
   ```python
   from util.<db> import <Db>Service
   ```
6. Add factory method to `Services` class:
   ```python
   @staticmethod
   def <db>():
       return <Db>Service()
   ```
7. (If applicable) Create `Base<Db>Repository` in `service/__init__.py`.
8. (If applicable) Add dependency to `requirements.txt` (check `fastapi-dependency-constraints` skill first).
9. Verify: `grep <DB>_URI config/base.py` and `grep <DB>_URI .env` both return results.
10. Verify: `grep Services.<db> service/__init__.py` shows the factory method.

---

## Reference: Existing MongoDB Pattern (source of truth)

When in doubt, open these files and replicate the structure:

| File | What to replicate |
|------|-------------------|
| `util/mongo.py` | Singleton `__new__` pattern, `settings.MONGO_URI` import |
| `config/base.py` → `BaseSetting` | Typed fields with `: str`, `Field(default=...)` for optionals |
| `.env` / `.env.example` | Key-value pairs matching `BaseSetting` field names |
| `service/__init__.py` → `BaseMongoRepository` | `__init__` with `Services.<db>()`, helper methods |
| `service/__init__.py` → `Services` | `@staticmethod` returning the singleton |