---
name: fastapi-mongo
description: "MongoDB collection naming conventions (mandatory) + MONGO_URI / MONGO_DB three-scenario decision tree for dashboard migrations. Use when creating new feature modules, adding MongoDB collections, or setting up MONGO_URI/MONGO_DB."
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
| Scenario ①: Dashboard migration WITH existing domain → `MONGO_URI` = `ai_showcase` cluster | `MONGO_URI="mongodb://ai-showcase:{password}@mongodb01-fusion-bt:27017,mongodb02-fusion-bt:27017,mongodb03-fusion-bt:27017/?authSource=admin&readPreference=secondaryPreferred"` and `MONGO_DB="fusion-app-{dashboard_id}"` |
| Scenario ②: Dashboard migration WITHOUT existing domain → custom `MONGO_URI` + `fusion-app-{dashboard_id}` | `MONGO_URI` = custom (user's choice), `MONGO_DB="fusion-app-{dashboard_id}"` |
| Scenario ③: NOT a dashboard migration → both custom | `MONGO_URI` and `MONGO_DB` both freely chosen by user |
| Access collection via `settings.MONGO_COLLECTION_*` | `self.get_collection(settings.MONGO_COLLECTION_USER)` |
| View collection uses `v_` prefix | `self.get_collection(f"v_{settings.MONGO_COLLECTION_USER}")` |
| Register new collection in `config/base.py` | `MONGO_COLLECTION_FEATURE: str` |
| Register new collection in `.env` | `MONGO_COLLECTION_FEATURE="feature"` |

## Anti-patterns (don't do this)

| Anti-pattern | Use instead |
| --- | --- |
| Hardcoded database URI in connection string | `MONGO_URI` via `.env` — see decision tree: Scenario ① uses `ai_showcase` cluster; Scenarios ② & ③ use custom URI |
| Hardcoded database name in connection string | `MONGO_DB` via `.env` — see decision tree: Scenarios ① & ② use `fusion-app-{dashboard_id}`; Scenario ③ uses custom name |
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
2. **MONGO_URI / MONGO_DB decision tree** (three scenarios): A guided three-branch decision tree for determining `MONGO_URI` and `MONGO_DB` based on whether the task is a dashboard migration and whether an existing domain exists.

---

## MONGO_URI & MONGO_DB — Decision Tree

Before configuring `MONGO_URI` and `MONGO_DB`, walk through this three-branch decision tree:

---

### Decision Tree

```
Is this a dashboard migration?
├── YES → Does the dashboard already have a domain (existing fusion app)?
│   ├── YES (existing domain) → Scenario ①
│   │     MONGO_URI = "mongodb://ai-showcase:{password}@mongodb01-fusion-bt:27017,mongodb02-fusion-bt:27017,mongodb03-fusion-bt:27017/?authSource=admin&readPreference=secondaryPreferred"
│   │     MONGO_DB  = "fusion-app-{dashboard_id}"
│   │
│   └── NO  (no domain yet) → Scenario ②
│         MONGO_URI = custom (user's choice — any MongoDB host)
│         MONGO_DB  = "fusion-app-{dashboard_id}"
│
└── NO  (not a dashboard migration) → Scenario ③
      MONGO_URI = custom (user's choice — any MongoDB host)
      MONGO_DB  = custom (user's choice — any database name)
```

---

### Scenario ① — Dashboard Migration WITH Existing Domain

**When:** Migrating a dashboard that already has an existing fusion app (domain) into the shared MongoDB cluster.

Use the `ai_showcase` cluster and `fusion-app-{dashboard_id}` database naming:

```env
MONGO_URI="mongodb://ai-showcase:{password}@mongodb01-fusion-bt:27017,mongodb02-fusion-bt:27017,mongodb03-fusion-bt:27017/?authSource=admin&readPreference=secondaryPreferred"
MONGO_DB="fusion-app-{dashboard_id}"
```

Where `{dashboard_id}` is the unique identifier (e.g., `tactical`, `sentinel`, `komandant`), producing database names like `fusion-app-tactical`, `fusion-app-sentinel`, etc.

### Scenario ② — Dashboard Migration WITHOUT Existing Domain

**When:** Migrating a dashboard, but the dashboard does **not** yet have an existing fusion app (domain). The `MONGO_URI` is freely chosen by the user — any MongoDB host they prefer. The `MONGO_DB` still follows the `fusion-app-{dashboard_id}` convention for future consistency if the dashboard later joins the shared cluster.

```env
MONGO_URI="mongodb://{username}:{password}@{host}:{port}/?authSource=admin"
MONGO_DB="fusion-app-{dashboard_id}"
```

The `MONGO_URI` here is **custom** — the user provides their own MongoDB host, port, and credentials.

### Scenario ③ — NOT a Dashboard Migration

**When:** The task is **not** a dashboard migration at all — it's a standalone app, a new feature, a POC, or any other non-migration context. Both `MONGO_URI` and `MONGO_DB` are **completely custom**, chosen freely by the user.

```env
MONGO_URI="mongodb://{username}:{password}@{host}:{port}/?authSource=admin"
MONGO_DB="my_app"
```

No `fusion-app-` prefix. No `ai-showcase` cluster. Everything is custom.

---

### Why `fusion-app-{dashboard_id}` (Scenarios ① & ②)

The `fusion-app-` prefix:
- Makes databases identifiable as app-owned (not system/admin DBs) in shared clusters
- Enables multi-tenant isolation at the database level
- Provides a consistent naming convention when multiple dashboards share a MongoDB instance
- Makes it easy to locate and manage databases in MongoDB Atlas / self-hosted clusters

### Guided Questions

Ask these in order:

1. **"Is this a dashboard migration?"**
   - **No** → Scenario ③ (custom `MONGO_URI`, custom `MONGO_DB`)

2. **"Does the dashboard already have a domain / existing fusion app?"**
   - **Yes** → Scenario ① (`ai_showcase` cluster + `fusion-app-{dashboard_id}`)
   - **No** → Scenario ② (custom `MONGO_URI` + `fusion-app-{dashboard_id}`)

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
6. Apply the MONGO_URI / MONGO_DB decision tree:
   - Scenario ① (migration + existing domain) → `ai_showcase` cluster + `fusion-app-{dashboard_id}`
   - Scenario ② (migration + no domain) → custom `MONGO_URI` + `fusion-app-{dashboard_id}`
   - Scenario ③ (not a migration) → custom `MONGO_URI` + custom `MONGO_DB`
7. Never use hardcoded collection name strings anywhere in the codebase.

---

## Verification

After setting up, verify:
- `grep MONGO_COLLECTION_ config/base.py` shows all collections with type annotations
- `grep MONGO_COLLECTION_ .env` shows all collections with values
- Every collection in `config/base.py` has a corresponding entry in `.env`
- Scenario ① (migration + existing domain): `MONGO_URI` contains `ai-showcase` and `mongodb01-fusion-bt`, `mongodb02-fusion-bt`, `mongodb03-fusion-bt`; `MONGO_DB` contains `fusion-app-`
- Scenario ② (migration + no domain): `MONGO_DB` contains `fusion-app-`; `MONGO_URI` is custom
- Scenario ③ (not a migration): both `MONGO_URI` and `MONGO_DB` are custom
- No hardcoded collection name string exists in any `service/*.py` or `router/*.py`
