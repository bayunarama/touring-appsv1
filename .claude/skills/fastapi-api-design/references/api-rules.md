# API & Architecture Rules

The absolute baseline rules for API design, response envelope, and architectural integrity.

---

## 1. Architectural Integrity

### Response Envelope (Non-Negotiable)

- Success MUST return `models.base_response.BaseResponse` with `models.metadata.MetadataSuccess`.
- Failure MUST raise `fastapi.HTTPException` with `detail=models.base_response.BaseResponseFailed(...).dict()`.
- Always use `execution_time` (snake_case). It is STRICTLY FORBIDDEN to invent `executionTime` or omit it.

### Layer Separation (Mandatory)

- `router/`: Thin controllers only (validate DTOs, call services, wrap responses).
- `dto/`: Pydantic request DTOs (including shared pagination/filter DTOs).
- `service/`: Business logic + MongoDB data access via `BaseMongoRepository`. Routers MUST NOT talk to MongoDB directly.
- `models/`: Response wrappers (`BaseResponse`, `BaseResponseFailed`, `Metadata*`, `Pagination`).
- `auth/`: JWT dependencies and auth utilities.
- `middleware/` and `router/middleware.py`: cross-cutting concerns (rate limit, decrypt payload).
- `exceptions/`: `FusionBaseException` hierarchy with `ErrorCategory`/`ErrorSubCategory`.
- `util/`: `mongo_query_builder`, `change_field_id`, crypto helpers, MongoDB/Redis clients.

### Factories Over Ad-hoc Clients

Prefer shared factories in `service.Services` for MongoDB/Redis: `Services.mongo()`, `Services.redis()`, `Services.a_redis()`. No ad-hoc client creation.

---

## 2. Strict API & Router Standards

### DTO-First Design

Every endpoint body MUST be a `dto/*DTO` Pydantic model (no "loose dict body" endpoints).

### Do Not Change API Shapes Silently

If the response/request shape needs to evolve, add/adjust DTOs/models and update all callers consistently.

### Router Module Contract (Not Optional)

- Each module in `router/<name>.py` MUST export a variable named `router`.
- Router prefix/tags MUST be built via `util.helper.router_param_builder(tag)`.
- Endpoint schema exposure MUST be gated with `util.helper.is_include_schema(tag, endpoint_name)`.

### Route Ordering

Static routes MUST be defined above path-parameter routes (e.g. `/{username}`) to prevent shadowing.

### Canonical Router Behavior

Routers are glue code only: validate → service call → wrap `BaseResponse`.

### Canonical Endpoint Template

```python
from time import time
import traceback
from fastapi import APIRouter, HTTPException
from util.helper import get_execution_time, router_param_builder, is_include_schema
from models.base_response import BaseResponseFailed, BaseResponse
from models.metadata import MetadataSuccess, MetadataFailed

tag = os.path.splitext(os.path.basename(os.path.abspath(__file__)))[0]
router = APIRouter(**router_param_builder(tag))

@router.post("/add", include_in_schema=is_include_schema(tag, "add"))
def add(dto: SomeDTO):
    start_time = time()
    try:
        return BaseResponse(
            data=service.add(dto),
            metaData=MetadataSuccess(execution_time=get_execution_time(start_time)),
        )
    except Exception as error:
        traceback.print_exc()
        raise HTTPException(
            status_code=400,
            detail=BaseResponseFailed(
                metaData=MetadataFailed(
                    execution_time=get_execution_time(start_time),
                    message=str(error),
                )
            ).dict(),
        )
```

### Exception Hierarchy

When raising business errors in the service layer, use `FusionBaseException` subclasses from `exceptions/`:

| Exception | Category | When to Use |
|-----------|----------|-------------|
| `ResourceNotFoundException` | NOT_FOUND | Entity does not exist |
| `DataNotFoundException` | NOT_FOUND | Expected data missing |
| `ValidationException` | VALIDATION | Input fails business rules |
| `ConfigurationException` | CONFIGURATION | Missing/wrong env or settings |
| `QueryExecutionException` | DATABASE | MongoDB query fails |
| `ConnectionException` | CONNECTION | DB/Redis connection lost |
| `TimeoutException` | TIMEOUT | Operation exceeds time limit |
| `ParsingException` | PARSING | Cannot parse request data |
| `UnsupportedOperationException` | UNSUPPORTED | Operation not available |
| `InternalException` | INTERNAL | Unhandled internal error |

---

## 6. Resilience & Fallback Protocol (MVP Guarantee)

### Garbage In, Solid Out

If the spec is incomplete, contradictory, or unclear:

1. Default to the existing `be-python` template conventions.
2. Keep the response envelope, middleware contracts, and router/service layering intact.
3. Prefer the smallest change that preserves backward compatibility.
4. When forced to choose, prioritize security and correctness over "quick hacks".

---

## Forbidden Patterns

| Pattern | Reason |
|---------|--------|
| Returning a raw `dict` instead of `BaseResponse` | Breaks the API contract + bypasses AES encryption |
| Missing `execution_time` in success or failure envelopes | Required by client middleware |
| DB access directly inside a router function | Violates layer separation |
| Business logic outside the `service/` layer | Violates layer separation |
| Skipping `is_include_schema(tag, endpoint_name)` | Breaks schema gating |
| Path-param routes before static routes | Starlette shadowing |
| `GET /<module>/get-all` | Must be `POST` with `FindDTO` body |
| `id` in URL path for update/delete | Use query param (delete) or body (update) |
| Reusing one DTO for create + update | Separate DTOs required |
| Hardcoding collection names | Use `settings.MONGO_COLLECTION_*` |
