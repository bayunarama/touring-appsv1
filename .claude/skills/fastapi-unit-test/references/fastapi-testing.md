# FastAPI Testing Fundamentals

> Reference: [FastAPI Testing Documentation](https://fastapi.tiangolo.com/tutorial/testing/).
> Load this file when creating a new test class or needing TestClient/AsyncClient examples.

## Contents

- [TestClient (sync)](#testclient-sync)
- [AsyncClient (async)](#asyncclient-async)
- [Headers, Body, Query, Cookies](#headers-body-query-cookies)
- [Error Responses](#error-responses)
- [Separate Test Files](#separate-test-files)
- [conftest.py Template](#conftestpy-template)
- [pytest.ini Configuration](#pytestini-configuration)

---

## TestClient (sync)

```python
from fastapi.testclient import TestClient
from your_app_module import app  # adjust import to your project

client = TestClient(app)

def test_read_main():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"msg": "Hello World"}
```

Use `def` (not `async def`) for sync test functions. Client calls are normal (not `await`).

## AsyncClient (async)

For projects with async endpoints (Motor/MongoDB, SQLAlchemy async, httpx, etc.), **use `httpx.AsyncClient`**:

```python
from httpx import AsyncClient, ASGITransport
from your_app_module import app  # adjust import to your project

async def test_async_endpoint():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        resp = await client.get("/api/v1/items/foo")
        assert resp.status_code == 200
```

The `conftest.py` provides `http_client` fixture — do not create it manually in test files.

## Headers, Body, Query, Cookies

```python
# Headers
resp = await client.get("/items/foo", headers={"X-Token": "coneofsilence"})

# Query parameters
resp = await client.get("/items/", params={"search": "foo"})

# POST with JSON body
resp = await client.post("/items/", json={"id": "baz", "title": "Baz"})

# Cookies
resp = await client.get("/me", cookies={"access_token": "..."})

# Path parameter (pass via URL string, FastAPI parses automatically)
resp = await client.get("/items/foo")
```

## Error Responses

```python
# 404 — item not found
resp = await client.get("/items/nonexistent")
assert resp.status_code == 404
assert resp.json()["detail"] == "Item not found"

# 400 — invalid header
resp = await client.get("/items/foo", headers={"X-Token": "wrong"})
assert resp.status_code == 400
assert resp.json()["detail"] == "Invalid X-Token header"

# 409 — duplicate
resp = await client.post("/items/", json={"id": "foo", "title": "Foo"})
assert resp.status_code == 409
assert resp.json()["detail"] == "Item already exists"
```

## Separate Test Files

```
.
├── app/
│   ├── __init__.py
│   ├── main.py          # app = FastAPI()
│   └── test_main.py     # from .main import app
```

Use relative import when the test file is in the same package as the app:

```python
from fastapi.testclient import TestClient
from .main import app

client = TestClient(app)

def test_read_main():
    response = client.get("/")
    assert response.status_code == 200
```

---

## conftest.py Template

Place at the root of your test directory (alongside `tests/`). Provides the core fixtures all tests depend on.

**Adapt the imports and model references to your project's structure.**

```python
import asyncio, pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

# --- Adjust these imports to your project ---
from your_app_module import app            # FastAPI app instance
from your_config_module import get_settings # Settings singleton
from your_db import get_db_client, init_db  # DB client + init

settings = get_settings()

@pytest.fixture(scope="session")
def event_loop():
    """Single event loop for all async tests."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest_asyncio.fixture(scope="session")
async def db_client():
    """DB client connected to the TEST database only."""
    client = get_db_client(settings.DB_URI)
    await init_db(
        database=client[settings.DB_NAME + "_test"],
        # document_models=[YourModel1, YourModel2],  # if using ODM
    )
    yield client
    client.close()

@pytest_asyncio.fixture
async def http_client(db_client):
    """Fresh AsyncClient per test function (no shared state)."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c

@pytest_asyncio.fixture
async def low_privilege_token(http_client) -> str:
    """Valid JWT for a restricted-role user.
    Adjust the login endpoint and credentials to your project's seed data."""
    resp = await http_client.post("/api/v1/auth/login",
        json={"email": "user@example.com", "password": "testpassword"})
    return resp.cookies.get("access_token", "")

@pytest_asyncio.fixture
async def admin_token(http_client) -> str:
    """Valid JWT for an admin/superuser.
    Adjust the login endpoint and credentials to your project's seed data."""
    resp = await http_client.post("/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "adminpassword"})
    return resp.cookies.get("access_token", "")
```

### Fixture Reference

| Fixture | Scope | Purpose |
|---------|-------|---------|
| `event_loop` | session | Single event loop for all async tests |
| `db_client` | session | DB client connected to `*_test` database |
| `http_client` | function | Fresh `AsyncClient` per test (isolation) |
| `low_privilege_token` | function | Valid JWT for a restricted-role user |
| `admin_token` | function | Valid JWT for an admin/superuser |

> Add more token fixtures if your RBAC model has additional roles (viewer, editor, moderator, etc.).

---

## pytest.ini Configuration

Place at the root of your backend project:

```ini
[pytest]
asyncio_mode = auto
testpaths = tests/unit
python_files = test_*.py
python_classes = Test*
python_functions = test_*
```

### Required Packages

```bash
pip install pytest pytest-asyncio httpx pytest-cov
```
