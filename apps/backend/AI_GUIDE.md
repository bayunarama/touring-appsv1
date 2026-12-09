# AI Guide — apps/backend (RideTogether API)

Python 3.10 + FastAPI. Supabase (Postgres, Auth, Realtime) is the data layer once `supabase-init` has been run.

## Commands (from apps/backend)

| Task | Command |
|---|---|
| Create venv + install | `npm run setup:backend` (from repo root) |
| Run (port 39197, Swagger at /docs) | `.venv/bin/python api.py --port 39197` (add `--reload` while developing) |
| Tests | `.venv/bin/python -m pytest` |

## Layout

`api.py` (entry, `ROUTER_MODULES`) · `config/base.py` (`settings`) · `router/<feature>.py` · `dto/<feature>.py` · `service/<feature>.py` · `models/` (`BaseResponse`, metadata) · `auth/` (Supabase JWT + `X-Internal-Token`) · `util/helper.py` · `tests/unit/`.

## Conventions (from the `fastapi-*` skills)

- Router: `tag` from file name, `router = APIRouter(**router_param_builder(tag))` (JWT required by default; `jwt=False` for public routes), register it in `ROUTER_MODULES`.
- RPC-style endpoints: `POST /x/add`, `PUT /x/update`, `DELETE /x/delete?id=`, `POST /x/get-all`, `GET /x/get-one?id=`, each gated by `is_include_schema(tag, name)`.
- Every response is `BaseResponse(data=..., metaData=MetadataSuccess(execution_time=...))`; failures raise `HTTPException(400, detail=BaseResponseFailed(...).dict())`.
- Config only through `settings.X`; add every new key to `.env.example`. Log with `loguru` only.

## Decisions that override skill examples

- Entry file is `api.py` and the port is **39197** (matches `scripts/dev.mjs`), venv is `.venv/`.
- Data layer is **Supabase**, not MongoDB/Redis; auth verifies Supabase-issued HS256 tokens against `SUPABASE_JWT_SECRET`.
- No `/agent-mgmt` router: the brief has no agent workforce.
