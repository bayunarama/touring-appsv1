# Logging Rules

The absolute baseline rules for logging, observability, and PII handling.

---

## Use `loguru.logger` Only

All logging must use `loguru.logger`. Never use `print()`.

```py
from loguru import logger

# Correct
logger.info("Processing user add request")
logger.error(f"Failed to insert user: {str(error)}")
logger.success(f"{_id} has been inserted.")
logger.warning("Rate limit approaching for user {user_id}")

# Wrong
print("Processing user add request")
```

---

## Structured Logging Patterns

The boilerplate uses field-based logging with loguru:

```py
logger.info(f"Login attempt: {censor_email(dto.email)}")
logger.success(f"{_id} has been inserted.")
logger.info(f"User already exist")
```

---

## What to Log

| Level | When to Use |
|-------|-------------|
| `logger.info(...)` | Normal flow — request received, operation completed |
| `logger.success(...)` | Successful write operation — insert, update confirmed |
| `logger.warning(...)` | Unexpected but recoverable — missing optional field, slow query |
| `logger.error(...)` | Failures that affect the response — DB errors, service exceptions |
| `logger.debug(...)` | Detailed trace data — only in development |

---

## What NOT to Log

- **Secrets:** tokens, passwords, API keys, connection strings, `ENC_SECRET`.
- **PII without masking:** email addresses must use `util.helper.censor_email(email)`; passwords must never appear.

```py
# Correct
logger.info(f"Login attempt: {censor_email(dto.email)}")

# Wrong — leaks PII and credentials
logger.info(f"Login: email={dto.email}, password={dto.password}")
```

---

## Forbidden Patterns

| Pattern | Reason |
|---------|--------|
| `print(...)` for any logging | Not captured by the log aggregator; disappears in production |
| Logging raw `dto.password` or token values | Secret/credential leakage |
| Logging unmasked email addresses | PII exposure |
| Using Python's built-in `logging` module | Project standard is `loguru`; avoid mixing loggers |
| `traceback.print_exc()` in production handlers | Use `logger.error()` with exception context instead |
