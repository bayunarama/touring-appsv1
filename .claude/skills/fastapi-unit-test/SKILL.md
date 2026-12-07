---
name: unit-test
description: "Unit tests for FastAPI backends — pure-function testing (JWT, bcrypt, AES, Pydantic DTOs), test infrastructure setup. Use when writing unit tests, or setting up pytest conftest and fixtures."
---

# unit-test — Unit & Agent QA Tests (FastAPI)

## Use this skill when

- Testing pure functions: JWT sign/decode, bcrypt hashing, AES encryption roundtrip, Pydantic DTO validation
- Setting up pytest infrastructure (`conftest.py`, `pytest.ini`, fixtures) for a FastAPI project
- Writing idempotent, isolated unit tests with proper async support
- Adding test coverage for auth, crypto, or schema boundaries

## Patterns (do this)

| Pattern | Example |
| --- | --- |
| Test files in dedicated test directory | `tests/unit/test_jwt.py` |
| File naming: `test_<area>.py` | `test_password.py`, `test_aes.py` |
| Use `httpx.AsyncClient` with `ASGITransport` | `async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:` |
| Separate test database | Append `_test` suffix to the database name |
| Async fixtures via `pytest_asyncio` | `@pytest_asyncio.fixture` for all async fixtures |
| Function-scoped HTTP client | Default pytest scope (no sharing between tests) |
| Assert exact status codes | `assert resp.status_code == 401`, not `!= 200` |
| Baseline "no 500" assertion | `assert resp.status_code != 500` in every test |
| Idempotent tests | Create and tear down own fixtures |
| Token fixtures from conftest | `low_privilege_token`, `admin_token` sourced from login fixture |

## Anti-patterns (don't do this)

| Anti-pattern | Use instead |
| --- | --- |
| `pytest.fixture` for async fixtures | `@pytest_asyncio.fixture` |
| Testing against production database | Separate test database (`_test` suffix) |
| Sharing mutable fixture state between tests | Function-scoped `http_client` |
| Asserting only `status_code != 200` | Assert exact expected code (401, 403, 422) |
| Skipping the 500 baseline check | Always `assert resp.status_code != 500` |
| Mixing unit tests with integration/penetration tests | Keep in dedicated `tests/unit/` directory |
| Testing business logic correctness in unit tests | Unit tests are for pure functions and schemas only |
| Hardcoding credentials in test bodies | Use fixtures (`low_privilege_token`, `admin_token`) |

---

## Overview

This skill covers two unit test objectives for FastAPI backends:

1. **Unit** — Pure-function tests for JWT sign/decode, bcrypt hashing, AES encryption roundtrip, and Pydantic DTO validation. No database or network dependencies.

## Key Files and Components

- **`tests/unit/`** — All unit test files (relative to backend root).
- **`conftest.py`** — Shared fixtures: DB client, `http_client`, role-based token fixtures.
- **`pytest.ini`** — Pytest config (`asyncio_mode = auto`, `testpaths = tests/unit`).
- **FastAPI app module** — The ASGI app instance used by `ASGITransport`.
- **Settings/config module** — DB URIs, JWT secrets, feature flags.

## Test Categories

| Objective | Priority | File | What It Covers |
|-----------|----------|------|----------------|
| Unit — JWT | High | `test_jwt.py` | Sign/decode roundtrip, algorithm verification, expired token rejection, `none` algorithm rejection |
| Unit — Password / bcrypt | High | `test_password.py` | bcrypt cost factor ≥ 10, correct/wrong/empty password verification |
| Unit — AES encryption | High | `test_aes.py` | Encrypt/decrypt roundtrip, ciphertext obfuscation, tamper detection |
| Unit — DTO validation | High | `test_dto.py` | Pydantic model validation, required fields, type coercion, custom validators |

## Quick Start

```bash
# Install test dependencies
pip install pytest pytest-asyncio httpx pytest-cov

# Run all unit tests
pytest tests/unit/ -v --tb=short

# Per objective
pytest tests/unit/test_jwt.py -v
pytest tests/unit/test_password.py -v

# With coverage (adjust --cov targets to your project's modules)
pytest tests/unit/ --cov=<your_auth_module> --cov=<your_models_module> --cov-report=term-missing
```

## Checklist: Adding a New Unit Test

1. Create `tests/unit/test_<area>.py` with `Test*` class.
2. Use `http_client` and role-based token fixtures from `conftest.py` if endpoint context is needed.
3. Assert exact expected outcomes (status codes, return values, error types).
4. Add `assert resp.status_code != 500` baseline for any endpoint tests.
5. Ensure test is idempotent — pure functions need no teardown; fixture-based tests create and tear down their own data.
6. Run `pytest tests/unit/test_<area>.py -v` to verify.

---

> FastAPI test client patterns, AsyncClient setup, conftest.py template, and pytest.ini configuration: [references/fastapi-testing.md](references/fastapi-testing.md)
>
> Objective-specific test guides:
> - Unit crypto/DTO tests: [references/test-unit.md](references/test-unit.md)
