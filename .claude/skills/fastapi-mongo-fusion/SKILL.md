---
name: fastapi-mongo-fusion
description: "MongoDB collection naming conventions (mandatory) and fusion-app-{dashboard_id} database naming for dashboard migration (optional). Use when creating new feature modules, adding MongoDB collections, or setting up MONGO_URI."
---

# mongo — MongoDB Database & Collection Naming (be-fastapi)

## Use this skill when

- Creating a new feature module that needs a MongoDB collection
- Adding a new `MONGO_COLLECTION_*` environment variable
- Setting up `MONGO_URI` for a new dashboard/app
- Deciding the database name or collection name for any new domain entity
- Reviewing or refactoring collection naming for consistency

## Patterns (do this)

| Pattern | Example |
| --- | --- |
| Collection env key: `MONGO_COLLECTION_{UPPER_SNAKE}` | `MONGO_COLLECTION_USER`, `MONGO_COLLECTION_GROUP`, `MONGO_COLLECTION_USER_STATUS`, `MONGO_COLLECTION_PERMISSION` |
| (Optional) `MONGO_URI` uses `fusion-app-{dashboard_id}` for dashboard migration | `MONGO_URI = "mongodb://localhost:27017/fusion-app-{dashboard_id}"` — only when migrating a dashboard |
| Access collection via `settings.MONGO_COLLECTION_*` | `self.get_collection(settings.MONGO_COLLECTION_USER)` |
| View collection uses `v_` prefix | `self.get_collection(f"v_{settings.MONGO_COLLECTION_USER}")` |
| Register new collection in `config/base.py` | `MONGO_COLLECTION_FEATURE: str` |
| Register new collection in `.env` | `MONGO_COLLECTION_FEATURE="feature"` |

## Anti-patterns (don't do this)

| Anti-pattern | Use instead |
| --- | --- |
| Hardcoded database name in connection string | `MONGO_URI` via `.env` (use `fusion-app-{dashboard_id}` if migrating a dashboard) |
| Hardcoded collection name string in service | `settings.MONGO_COLLECTION_*` |
| Collection env key in `camelCase` or `lowercase` | Always `UPPER_SNAKE_CASE` |
| Skipping `.env` entry for new collection | Always mirror in both `config/base.py` and `.env` |
| Ad-hoc collection name in `get_collection("hardcoded_name")` | Always use `settings.MONGO_COLLECTION_*` |
| New feature created without a corresponding `MONGO_COLLECTION_*` | Every domain entity needs a collection env key |

---

## Overview

This skill codifies the MongoDB database and collection naming conventions used across **all be-python FastAPI projects** scaffolded from the boilerplate. Every new feature module must follow these conventions so that collection names are consistent, discoverable, and centrally managed.

This skill covers two independent conventions:

1. **Collection naming convention** (mandatory): Every collection is referenced via `MONGO_COLLECTION_{UPPER_SNAKE_MODULE}` — consistent across all be-python projects.
2. **Database naming** (optional — dashboard migration only): Use `fusion-app-{dashboard_id}` as `MONGO_DB` **only when migrating a dashboard** into a MongoDB cluster with other dashboards, so each database is easily identifiable.

---

## MONGO_DB — Fusion Database Naming (Optional — Dashboard Migration Only)

### When to use `fusion-app-{dashboard_id}`

The `fusion-app-{dashboard_id}` naming is **optional** and only applies when the user is **migrating a dashboard** into a shared MongoDB cluster where multiple apps coexist. In that scenario, the prefix makes each dashboard's database easily identifiable.

For a standalone app or a single-dashboard deployment, a simple database name is fine — no `fusion-app-` prefix required.

### The Convention (dashboard migration only)

When migrating a dashboard, name the database:

```
MONGO_URI = "mongodb://{host}:{port}/fusion-app-{dashboard_id}"
```

Where:
- `{dashboard_id}` is the unique identifier for the dashboard/app (e.g., `tactical`, `sentinel`, `komandant`)
- The full database name becomes: `fusion-app-tactical`, `fusion-app-sentinel`, etc.

### Why (migration context)

The `fusion-app-` prefix:
- Makes databases identifiable as app-owned (not system/admin DBs) in shared clusters
- Enables multi-tenant isolation at the database level
- Provides a consistent naming convention when multiple dashboards share a MongoDB instance
- Makes it easy to locate and manage databases in MongoDB Atlas / self-hosted clusters

### When NOT to use it

Skip `fusion-app-` when:
- The app is standalone (not migrating a dashboard)
- No dashboard migration is planned

In those cases, a straightforward database name is sufficient:
```env
MONGO_URI="mongodb://{username}:{password}@{host}:{port}/authSource={MONGO_DB}"
MONGO_DB="my_app"
```

### Guided question

Before applying `fusion-app-{dashboard_id}`, ask:
> "Is this a fusion dashboard?"

- **Yes** → use `fusion-app-{dashboard_id}` as MONGO_DB
- **No** → use a simple descriptive database name

### Example: `.env` entry (migration scenario)

```env
MONGO_URI="mongodb://{username}:{password}@{host}:{port}/authSource={MONGO_DB}"
MONGO_DB="fusion-app-{dashboard_id}"
```

---

## Collection Naming Convention

### The Rule

Every MongoDB collection MUST be referenced via a `MONGO_COLLECTION_{UPPER_SNAKE_MODULE}` environment variable. The `{UPPER_SNAKE_MODULE}` is derived from the domain entity name:

| Domain Entity | Collection Env Key | Typical `.env` Value |
|---------------|--------------------|-----------------------|
| User | `MONGO_COLLECTION_USER` | `user` |
| Group | `MONGO_COLLECTION_GROUP` | `group` |
| Permission | `MONGO_COLLECTION_PERMISSION` | `permission` |
| User Status | `MONGO_COLLECTION_USER_STATUS` | `user_status` |
| Foo Bar | `MONGO_COLLECTION_FOO_BAR` | `foo_bar` |
| Dashboard Widget | `MONGO_COLLECTION_DASHBOARD_WIDGET` | `dashboard_widget` |

### Derivation Rules

1. Start with the **domain entity name** in snake_case (e.g., `user_status`, `dashboard_widget`, `audit_log`).
2. Convert to **UPPER_SNAKE_CASE**: `USER_STATUS`, `DASHBOARD_WIDGET`, `AUDIT_LOG`.
3. Prefix with `MONGO_COLLECTION_`: → `MONGO_COLLECTION_USER_STATUS`, `MONGO_COLLECTION_DASHBOARD_WIDGET`, `MONGO_COLLECTION_AUDIT_LOG`.
4. The **`.env` value** is the original snake_case: `user_status`, `dashboard_widget`, `audit_log`.

### Special Cases

| Case | Convention | Example |
|------|-----------|---------|
| Single-word entity | `MONGO_COLLECTION_{WORD}` | `MONGO_COLLECTION_USER` |
| Multi-word entity | `MONGO_COLLECTION_{WORD1}_{WORD2}` | `MONGO_COLLECTION_USER_STATUS` |
| Sub-entity (belongs to parent) | `MONGO_COLLECTION_{PARENT}_{CHILD}` | `MONGO_COLLECTION_USER_PREFERENCE` |
| Junction/relation table | `MONGO_COLLECTION_{ENTITY1}_{ENTITY2}` | `MONGO_COLLECTION_USER_GROUP` |

---

## Full Checklist: New Feature with MongoDB Collection

1. Determine the domain entity name in **snake_case** (e.g., `audit_log`).
2. Create the env key: `MONGO_COLLECTION_{UPPER_SNAKE}` → `MONGO_COLLECTION_AUDIT_LOG`.
3. Add a typed field in `config/base.py`:
   ```python
   MONGO_COLLECTION_AUDIT_LOG: str
   ```
4. Add the `.env` entry:
   ```env
   MONGO_COLLECTION_AUDIT_LOG="audit_log"
   ```
5. In the service class, reference via `settings`:
   ```python
   self.collection = self.get_collection(settings.MONGO_COLLECTION_AUDIT_LOG)
   self.collection_view = self.get_collection(f"v_{settings.MONGO_COLLECTION_AUDIT_LOG}")
   ```
6. (Optional) If migrating a dashboard, verify `MONGO_DB` follows `fusion-app-{dashboard_id}` format.
7. Never use hardcoded collection name strings anywhere in the codebase.

---

## Verification

After setting up, verify:
- `grep MONGO_COLLECTION_ config/base.py` shows all collections with type annotations
- `grep MONGO_COLLECTION_ .env` shows all collections with values
- Every collection in `config/base.py` has a corresponding entry in `.env`
- (Only if migrating a dashboard) `MONGO_URI` contains `fusion-app-`
- No hardcoded collection name string exists in any `service/*.py` or `router/*.py`
