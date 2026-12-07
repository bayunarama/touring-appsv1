# File Naming Rules

The absolute baseline rules for file and module naming in the be-python boilerplate.

---

## 5. Naming Conventions (Mandatory)

### Files & Modules

Follow existing template conventions within the backend. Do not introduce new naming styles.

### Feature Layout (Mandatory)

When adding a new module, use the established layout:

```
dto/
└── <feature>.py          ← <Feature>DTO, Update<Feature>DTO, Find<Feature>DTO(FindDTO)

service/
└── <feature>.py          ← class <Feature>(BaseMongoRepository)

router/
└── <feature>.py          ← router = APIRouter(**router_param_builder(tag))
```

### DTO Naming

| Class | Pattern | Example |
|-------|---------|---------|
| Create payload | `<Feature>DTO` | `UserDTO` |
| Update payload | `Update<Feature>DTO` | `UpdateUserDTO` |
| Search / filter | `Find<Feature>DTO` | `FindUserDTO` |

### Service Naming

| Element | Pattern | Example |
|---------|---------|---------|
| Class name | `<Feature>` (PascalCase) | `class User(BaseMongoRepository)` |
| Method names | `snake_case` verbs | `add`, `update`, `delete`, `get_by_id`, `get_all` |

### Router Naming

| Element | Pattern | Example |
|---------|---------|---------|
| Tag variable | `tag = "<feature>"` | `tag = "user"` (derived from filename) |
| Exported variable | `router` (always this name) | `router = APIRouter(...)` |

### Router Registration

After creating `router/<feature>.py`, add it to `ROUTER_MODULES` in `main.py`:

```python
ROUTER_MODULES = {
    "auth": "auth",
    "user": "user",
    "feature": "feature",    # ← new module
}
```

Also add the MongoDB collection name:
```python
# config/base.py
MONGO_COLLECTION_FEATURE: str

# .env
MONGO_COLLECTION_FEATURE=feature
```

---

## Forbidden Patterns

| Pattern | Reason |
|---------|--------|
| `router/ProductManager.py` (PascalCase filename) | Python files must be `snake_case` |
| Creating a router without registering it in `main.py` | The module will never load |
| Putting multiple unrelated features in one DTO file | One feature per file — keeps scope clear |
| Naming the exported router anything other than `router` | `main.py` relies on the `router` variable name |
| Multi-word files in `kebab-case` or `camelCase` | Python files must be `snake_case` |
