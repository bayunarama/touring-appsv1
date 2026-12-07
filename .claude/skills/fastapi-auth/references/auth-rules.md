# Auth & Security Rules

The absolute baseline rules for authentication, security, and middleware contracts.

---

## 4. Authentication, Security & Middleware Contracts

### JWT Dependencies (Use the Correct One)

| Dependency | When to Use |
|------------|-------------|
| `JWTBearer()` | Standard protected routes |
| `JWTRefresh()` | Refresh-token routes |
| `JWTChangeUserId()` | User/permission context must be injected/mutated for `add`/`update` |
| `JWTChangeCreatedBy()` | Ownership tracking on `add`/`update` |
| `JWTFilterUserIdBody` | Scope `get-all` queries to current user |

### Default Auth Behavior

Default router auth is controlled via `router_param_builder(tag, jwt=True)`. When `settings.JWT_ACTIVE` is `True`, all routes are JWT-protected unless overridden.

### Encryption & Payload Middleware (Do Not Bypass)

- If `settings.ENC_ACTIVE == True`, request bodies for `POST/PUT/PATCH` are decrypted by `router/middleware.py` (`DecryptPayload`).
- `DecryptPayload` expects `{ "hashedPayload": "<base64 AES ECB ciphertext>" }`.
- `BaseResponse.model_dump()` and `BaseResponseFailed.dict()` automatically encrypt responses.
- It is STRICTLY FORBIDDEN to "return raw dict" unless the endpoint is intentionally streaming/downloading.

### Secret Hygiene

Never log secrets (tokens, passwords, OTPs). Use existing masking helpers:
- `util.helper.censor_email(email)` — masks email addresses
- Never return password hashes in responses — replace with `"##########"`

### Error Handling Contract

Any failure path must raise `HTTPException(status_code=...)` and carry the standard failure envelope in `detail`.

---

## Forbidden Patterns

| Pattern | Use Instead |
|---------|-------------|
| Manually parsing `Authorization` header | `JWTBearer()` / `JWTChangeUserId()` |
| Rolling your own JWT validation | The `auth/` module only |
| Public route without explicit `jwt=False` or `dependencies=[]` | All routes JWT-protected by default |
| Storing raw passwords | `util.helper.encrypt()` (bcrypt) |
| Hardcoded `JWT_SECRET` | `settings.JWT_SECRET` from env |
| Logging `dto.password` or token values | Never — even at DEBUG |
| Logging unmasked emails | `censor_email(email)` first |
| Returning password hashes in any response | Strip before returning |
| Checking `settings.JWT_ACTIVE` in endpoint logic | Handled by `router_param_builder` |
| Trusting client-provided `userId` | `JWTChangeUserId` injects from token |

---

## Session Management

### Single-Login Enforcement

- When `multiLogin == false`, store the active JWT in Redis under `session:{user_id}`.
- `JWTBearer` enforces that the presented token matches the stored Redis value.
- Mismatch → 403 "Invalid session".

### Multi-Login

- When `multiLogin == true`, `JWTBearer` only validates the token itself — no Redis check.

---

## RBAC Dependencies

| Dependency | Purpose |
|------------|---------|
| `JWTChangeUserId` / `JWTChangeCreatedBy` | Injects `id`, `userId`, `createdBy`, `permissionId` into request body for `add`/`update` |
| `JWTFilterUserIdBody` | Scopes `get-all` queries to current user |
