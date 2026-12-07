---
name: file-naming
description: "File naming and module structuring rules for Python/FastAPI. Load when adding a new feature module, creating new files, or organizing code."
---

# File Naming & Module Structure

---

## New Feature Module Layout

When adding a new feature/module, create all three layers:

```
dto/
└── <feature>.py          ← <Feature>DTO, Update<Feature>DTO, Find<Feature>DTO(FindDTO)

service/
└── <feature>.py          ← class <Feature>(BaseMongoRepository)

router/
└── <feature>.py          ← router = APIRouter(**router_param_builder(tag))
```

---

## Naming Rules Per Layer

### DTO (`dto/<feature>.py`)

| Class | Pattern | Example |
|-------|---------|---------|
| Create payload | `<Feature>DTO` | `UserDTO` |
| Update payload | `Update<Feature>DTO` | `UpdateUserDTO` |
| Search / filter | `Find<Feature>DTO` | `FindUserDTO` |

### Service (`service/<feature>.py`)

| Element | Pattern | Example |
|---------|---------|---------|
| Class name | `<Feature>` (PascalCase) | `class User(BaseMongoRepository)` |
| Method names | `snake_case` verbs | `add`, `update`, `delete`, `get_by_id`, `get_all` |

### Router (`router/<feature>.py`)

| Element | Pattern | Example |
|---------|---------|---------|
| Tag variable | `tag = "<feature>"` | `tag = "user"` (derived from filename) |
| Exported variable | `router` (always this name) | `router = APIRouter(...)` |

---

## File Naming Convention

| Layer | Convention | Example |
|-------|-----------|---------|
| DTO | `snake_case.py` | `user_group.py` |
| Service | `snake_case.py` | `user_group.py` |
| Router | `snake_case.py` | `user_group.py` |

Multi-word features use `snake_case` — never `kebab-case` or `camelCase` for Python file names.

---

## Registering a New Router

After creating `router/<feature>.py`, add it to `ROUTER_MODULES` in `main.py`:

```python
ROUTER_MODULES = {
    "auth": "auth",
    "user": "user",
    "feature": "feature",    # ← new module
}
```

Also add the MongoDB collection name env key to `.env` and `config/base.py`:
```python
MONGO_COLLECTION_FEATURE: str
```

---

## Forbidden Patterns

| Pattern | Reason |
|---------|--------|
| `router/ProductManager.py` (PascalCase filename) | Python files must be `snake_case` |
| Creating a router without registering it in `main.py` | The module will never load |
| Putting multiple unrelated features in one DTO file | One feature per file — keeps scope clear |
| Naming the exported router anything other than `router` | `main.py` relies on the `router` variable name |

---

> Detailed rules, forbidden-pattern matrix, naming conventions per layer, and router registration: [references/file-naming-rules.md](references/file-naming-rules.md)
