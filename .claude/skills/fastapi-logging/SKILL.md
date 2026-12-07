---
name: logging
description: "Logging and observability rules for Python/FastAPI. Load when adding logs, debugging, or instrumenting services."
---

# Logging & Observability

---

## Use `loguru.logger` Only

All logging must use `loguru.logger`. Never use `print()`.

```py
from loguru import logger

# Correct
logger.info("Processing user add request")
logger.error(f"Failed to insert user: {str(error)}")
logger.success(f"{_id} has been inserted.")

# Wrong
print("Processing user add request")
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

- **Secrets:** JWT tokens, passwords, API keys, connection strings, encryption secrets.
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
| `print(...)` for any logging | Not captured by log aggregator; disappears in production |
| Logging raw `dto.password` or token values | Secret/credential leakage |
| Logging unmasked email addresses | PII exposure |
| Using Python's built-in `logging` module | Project standard is `loguru`; avoid mixing loggers |
| `traceback.print_exc()` in production handlers | Use `logger.error()` with exception context instead |

---

> Detailed rules, forbidden-pattern matrix, structured logging patterns, PII masking, and production logging guidelines: [references/logging-rules.md](references/logging-rules.md)
