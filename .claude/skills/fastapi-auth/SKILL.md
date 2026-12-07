---
name: auth
description: "be-python JWT auth: bearer tokens, session management (Redis-backed single-login), password hashing, and FastAPI dependencies for ownership/scoping. Use for login, registration, token refresh, route protection, or RBAC."
---

# auth — Authentication & Authorization (be-python)

## Use this skill when

- Implementing login, registration, or token refresh
- Protecting an endpoint or making a public route inside a JWT-protected router
- Injecting current-user context (`JWTChangeUserId`, `JWTChangeCreatedBy`)
- Scoping list endpoints to current user/org (`JWTFilterUserIdBody`)
- Configuring single-login vs. multi-login behavior
- Hashing or verifying passwords

## Patterns (do this)

| Pattern | Example |
| --- | --- |
| Default-protect a router | `router = APIRouter(**router_param_builder(tag))` (jwt=True by default) |
| Public router (login, register, health) | `router = APIRouter(**router_param_builder(tag, jwt=False))` |
| Public endpoint inside protected router | `@router.post("/login", dependencies=[], include_in_schema=...)` |
| Verify token only | `Depends(JWTBearer())` |
| Inject user identity into body | `Depends(JWTChangeUserId)` for `add`/`update` |
| Scope list query to current user | `Depends(JWTFilterUserIdBody)` then read `request.state.find_dto` |
| Hash password before storing | `util.helper.encrypt(plain)` (bcrypt) |
| Mask PII in logs | `logger.info(f"login: {censor_email(dto.email)}")` |
| Single-login enforcement | `redis.setex(f"session:{user_id}", JWT_EXPIRED, token)` |
| Source secrets from settings | `settings.JWT_SECRET`, `settings.JWT_EXPIRED` |

## Anti-patterns (don't do this)

| Anti-pattern | Use instead |
| --- | --- |
| `request.headers.get("Authorization")` parsing manually | `JWTBearer()` / `JWTChangeUserId()` |
| Rolling your own JWT validation | The `auth/` module only |
| Public route without explicit `jwt=False` or `dependencies=[]` | All routes JWT-protected by default |
| Storing raw passwords | `util.helper.encrypt()` (bcrypt) |
| Hardcoded `JWT_SECRET` | `settings.JWT_SECRET` from env |
| Logging `dto.password` or token values | Never — even at DEBUG |
| Logging unmasked emails | `censor_email(email)` first |
| Returning password hashes in any response | Strip before returning (replace with `"##########"`) |
| Checking `settings.JWT_ACTIVE` in endpoint logic | Handled by `router_param_builder` |
| Trusting client-provided `userId` | `JWTChangeUserId` injects from token |

---

## Overview

Authentication uses JWT Bearer tokens issued by `auth/auth_handler.py` and validated via FastAPI dependency injection classes in `auth/auth_bearer.py`. Sessions can be single-login (Redis-backed) or multi-login depending on the `multiLogin` JWT payload flag.

## Key Files and Components

- **`auth/auth_handler.py`**: Core JWT logic — `sign_jwt`, `decode_jwt`, `get_password_hash`, `verify_password`.
- **`auth/auth_bearer.py`**: FastAPI dependency classes for route protection.
- **`router/auth.py`**: Authentication router — `/login`, `/register`, `/refresh_token` endpoints.
- **`service/auth.py`**: `AuthService` — credential verification against MongoDB.
- **`dto/auth.py`**: `AuthDTO` (login), `RegisterDTO` (registration).
- **`config/base.py`**: `BaseSetting` — `JWT_SECRET`, `JWT_ALGORITH`, `JWT_EXPIRED`, `JWT_REFRESH`, `JWT_ACTIVE`.

## JWT Dependencies

| Dependency | File | When to Use |
|------------|------|-------------|
| `JWTBearer()` | `auth/auth_bearer.py` | Standard protected routes |
| `JWTRefresh()` | `auth/auth_bearer.py` | Refresh-token routes |
| `JWTChangeUserId()` | `auth/auth_bearer.py` | Inject `id`, `userId`, `permissionId` into request body for `add`/`update` |
| `JWTChangeCreatedBy()` | `auth/auth_bearer.py` | Inject `createdBy` for ownership tracking |
| `JWTFilterUserIdBody` | `auth/auth_bearer.py` | Scope `get-all` queries to current user |

## Session Management: Single-Login vs. Multi-Login

Controlled by `multiLogin` flag in the JWT payload (set during login based on user settings):

- **`multiLogin: true`**: Multiple concurrent sessions allowed. `JWTBearer` only validates the token itself.
- **`multiLogin: false`**: Single active session.
  - Login stores the access token in Redis under `session:{user_id}`.
  - `JWTBearer` compares presented token against stored Redis value.
  - Mismatch → 403 "Invalid session" (user logged in elsewhere).

## RBAC & Ownership Scoping

- **`JWTChangeUserId` / `JWTChangeCreatedBy`**: Used on `add`/`update` endpoints. Injects `userId`/`createdBy` from the token — prevents users from spoofing ownership.
- **`JWTFilterUserIdBody`**: Used on `get-all` endpoints. Appends filters to `FindDTO.filters` and stores modified DTO in `request.state.find_dto`.

## Checklist: Adding a New Protected Endpoint

1. Place the endpoint in a router initialized with `router_param_builder(tag)` (JWT-protected by default).
2. For user context, add `Depends(JWTBearer())`.
3. For `add`/`update` ownership, use `Depends(JWTChangeUserId)` or `Depends(JWTChangeCreatedBy)`.
4. For scoped `get-all`, use `Depends(JWTFilterUserIdBody)`.
5. Never include password hashes in responses — strip before returning.

---

> Detailed rules, full forbidden-pattern matrix, session management, RBAC dependencies, encryption middleware, and security middleware flags: [references/auth-rules.md](references/auth-rules.md)
