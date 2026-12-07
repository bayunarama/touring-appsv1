---
name: api-design
description: "be-python FastAPI conventions: router/DTO/service layout, BaseResponse envelope, JWT, pagination, file naming, encrypted payloads. Use when adding or changing endpoints, DTOs, or module boundaries."
---

# api-design — FastAPI API & Interface Conventions (be-python)

## Use this skill when

- Adding a new FastAPI router/module or endpoint to the be-python boilerplate
- Designing or changing request DTOs (`UserDTO`, `UpdateUserDTO`, `FindUserDTO`)
- Standardising response shapes, pagination, or error envelopes
- Naming a new file in `router/`, `dto/`, or `service/`
- Wiring router enablement (`ENABLED_ROUTERS`, `--routers` CLI flag, `is_include_schema`)

## Patterns (do this)

| Pattern | Example |
| --- | --- |
| Build router with `router_param_builder(tag)` | `router = APIRouter(**router_param_builder("user"))` |
| Gate every endpoint via `is_include_schema` | `@router.post("/add", include_in_schema=is_include_schema(tag, "add"))` |
| Standard CRUD verbs in `kebab-case` | `add`, `update`, `delete`, `get-all`, `get-one` |
| `id` for delete/get-one as **query param** | `DELETE /user/delete?id=...` |
| `id` for update inside the **request body** | `PUT /user/update` with `UpdateUserDTO.id` |
| `get-all` is **POST** with `FindDTO` body | `POST /user/get-all` carries pagination + filters |
| Wrap success in `BaseResponse + MetadataSuccess` | `BaseResponse(data=..., metaData=MetadataSuccess(execution_time=get_execution_time(start_time)))` |
| Wrap failure in `HTTPException(detail=BaseResponseFailed(...).dict())` | Always include `execution_time`, never leak secrets |
| List endpoints include `Pagination.count_total_pages(dto.size, count)` | Inside `MetadataSuccess.pagination` |
| Measure execution time | `start_time = time()` ... `get_execution_time(start_time)` |

## Anti-patterns (don't do this)

| Anti-pattern | Use instead |
| --- | --- |
| `DELETE /<module>/delete/{id}` (path param) | `DELETE /<module>/delete?id=...` (query param) |
| `GET /<module>/get-all` | `POST /<module>/get-all` with `FindDTO` body |
| `PUT /<module>/update/{id}` | `id` field inside `UpdateUserDTO` body |
| `router = APIRouter(prefix=..., tags=...)` raw | `router_param_builder(tag)` is mandatory |
| Missing `is_include_schema` on an endpoint | Schema exposure must be gated per endpoint |
| `metadata` or `meta_data` field | Always `metaData` (camelCase) |
| `executionTime` field | Always `execution_time` (snake_case) |
| Returning a raw dict | Always `BaseResponse` (envelope + encryption contract) |
| `def add(data: dict)` untyped input | Typed Pydantic DTO |
| Validating in service layer | Validate at the DTO boundary |
| Reusing one DTO for create + update | Separate `UserDTO` and `UpdateUserDTO` |
| Path param before static route | Static routes declared first (avoids Starlette shadowing) |

---

## Overview

This boilerplate's API surface follows established conventions for router structure, DTO modeling, response wrapping, pagination, and optional AES encryption at the HTTP boundary.

## Template map (what lives where)

- `main.py`
  - FastAPI app entrypoint, `ROUTER_MODULES` dict, CLI arg parsing, middleware, uvicorn runner
- `config/base.py`
  - `BaseSetting` via `pydantic.v1.BaseSettings`
  - `Setting` singleton that loads `.env` + CLI overrides
  - Builds `ACTIVE_ROUTERS` for schema inclusion
- `router/`
  - FastAPI routers (one file per module)
  - Conventional endpoints: `add`, `update`, `delete`, `get-all`, `get-one`, etc.
- `dto/`
  - Pydantic DTOs for request bodies (`BaseFindDTO`, `FindDTO`, per-module DTOs)
- `service/`
  - Business logic + MongoDB access via `BaseMongoRepository`
  - `Services` factory for `mongo()`, `redis()`, `a_redis()`
- `models/`
  - `BaseResponse`, `BaseResponseFailed`, `MetadataSuccess`, `MetadataFailed`, `Pagination`
- `auth/`
  - JWT signing/decoding (`auth_handler.py`)
  - FastAPI auth dependencies (`auth_bearer.py`)
- `middleware/` and `router/middleware.py`
  - `RateLimitMiddleware` (Redis-backed), `DecryptPayload` (AES decryption)
- `util/`
  - `mongo_query_builder`, `change_field_id`, crypto helpers, MongoDB/Redis clients
- `exceptions/`
  - `FusionBaseException` hierarchy with `ErrorCategory`/`ErrorSubCategory`

## Runtime & configuration conventions

### Run the server

```bash
python main.py --port 8020
python main.py --routers auth[login:refresh],user[get-all:get-one] --port 8020
```

### Router enablement

1) `--routers` CLI arg (comma-separated, supports endpoint filtering with brackets)
2) `ENABLED_ROUTERS` env (comma-separated allowlist; empty = all routers enabled)

## Router + endpoint design (the public contract)

### Router construction pattern

- `tag` is derived from the filename: `tag = os.path.splitext(os.path.basename(os.path.abspath(__file__)))[0]`
- `APIRouter` is created via `router_param_builder(tag)`
- Every endpoint uses `include_in_schema=is_include_schema(tag, endpoint_name)`

### Endpoint path style (RPC-style)

- `POST /<module>/add`
- `PUT /<module>/update`
- `DELETE /<module>/delete?id=...`
- `POST /<module>/get-all` (filter + pagination in request body)
- `GET /<module>/get-one?id=...`

## DTO conventions (inputs)

- DTOs live in `dto/` and extend `pydantic.BaseModel`.
- `FindDTO` extends `BaseFindDTO` with `filters: list`.
- `BaseFindDTO` fields: `search`, `search_by` (list), `operator`, `orderBy`, `order`, `page`, `size`, `searchIgnoreSpecial`.
- `UpdateDto` extends `CreateDto` and adds `id: str`.
- Validate at boundaries (DTO/router). Services assume DTOs are well-formed.

## Response envelope conventions (outputs)

### Success

```python
start_time = time()
return BaseResponse(
    data=data,
    metaData=MetadataSuccess(execution_time=get_execution_time(start_time)),
)
```

### Success with pagination

```python
data, count = obj.get_all(dto)
return BaseResponse(
    data=data,
    metaData=MetadataSuccess(
        pagination=Pagination.count_total_pages(dto.size, count),
        execution_time=get_execution_time(start_time),
    ),
)
```

### Failure

```python
except Exception as error:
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

## Optional payload encryption (ENC_ACTIVE)

When `settings.ENC_ACTIVE == True`:

- `DecryptPayload` middleware decrypts `{ "hashedPayload": "<base64 AES ECB>" }` for POST/PUT/PATCH requests
- `BaseResponse.model_dump()` and `BaseResponseFailed.dict()` automatically encrypt the entire response payload
- Never encrypt manually in handlers

## Checklist: add a new module/router

1. Create `dto/<module>.py` (request schemas and validators)
2. Create `service/<module>.py` (business logic extending `BaseMongoRepository`)
3. Create `router/<module>.py` — `router_param_builder(tag)`, `BaseResponse`, `is_include_schema`
4. Register in `main.py` (`ROUTER_MODULES` dict)
5. Add collection name env key to `.env` and `config/base.py`

---

> Detailed rules, full forbidden-pattern matrix, architectural integrity, canonical endpoint template, and the new-module checklist: [references/api-rules.md](references/api-rules.md)
