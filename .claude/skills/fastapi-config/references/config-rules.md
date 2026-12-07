# Configuration & Dependency Rules

The absolute baseline rules for settings management, dependencies, and environment configuration.

---

## Settings Source of Truth

Prefer `from config.base import settings`. Do NOT sprinkle `os.getenv(...)` in business logic.

---

## Configuration Rules

### Adding a New Environment Variable

1. Add to `.env` with a default or example value.
2. Add to `config/base.py` as a typed field in `BaseSetting` class (use `Field(default=...)` for optional).
3. Access via `settings.VAR` — never `os.getenv("VAR")`.

### Running the Server

- Always use `python main.py` (not `uvicorn` CLI) — argparse fires at import time.
- Override env at runtime: `python main.py --update_env "JWT_ACTIVE=False"`.
- Load alternate env file: `python main.py --file_env .env.staging`.

### AES Encryption

- `settings.ENC_ACTIVE` controls both request decryption and response encryption.
- `util/aes_encryption.py` provides `encrypt_aes_data()` and `decrypt_aes_data()`.
- `BaseResponse.model_dump()` auto-encrypts when `ENC_ACTIVE=True` — never encrypt manually in handlers.
- `DecryptPayload` middleware handles incoming request decryption transparently.

---

## Dependency Constraints

### No Additional Installations for Boilerplate Code

- The boilerplate is designed to run with existing dependencies in `requirements.txt`.
- If a boilerplate implementation seems to require a new library, adjust the implementation to use existing tools.
- Do NOT run `pip install`, `poetry add`, or any package manager for boilerplate work.

### New Features Allowed

- You may add new dependencies if strictly required for a completely new feature.
- If you add a new dependency, you MUST document and append it to `requirements.txt`.

### Key Existing Dependencies

| Package | Purpose |
|---------|---------|
| `fastapi` + `uvicorn` | Web framework + ASGI server |
| `pydantic` (v2) | DTO validation |
| `pymongo` | MongoDB driver |
| `redis` | Redis client |
| `PyJWT` | JWT token handling |
| `bcrypt` | Password hashing |
| `pycryptodome` | AES encryption |
| `loguru` | Structured logging |
| `python-dotenv` | `.env` file loading |

---

## Virtual Environment Rules

- Always create a virtual environment: `python -m venv venv`.
- Activate before installation: `source venv/bin/activate`.
- Strict isolation — do not install dependencies globally.
- Ensure `venv/` is in `.gitignore`.

---

## Forbidden Patterns

| Pattern | Use Instead |
|---------|-------------|
| `os.getenv("VAR")` in app code | `settings.VAR` |
| Hardcoded secrets, URIs, or feature flags | `settings.*` from env |
| `uvicorn api:app --reload` | `python main.py` |
| `if True:` toggles | `settings.<FLAG>` |
| `settings.JWT_ACTIVE` check inside endpoints | Handled by `router_param_builder` |
| New env var without `.env` entry | Always document |
| Installing deps globally (no venv) | Isolated `venv/` |
| `pip install <pkg>` for boilerplate work | Use existing deps; only add for genuinely new features |
| New env var without type annotation | Pydantic needs typed fields for validation |
| Manual AES encryption in handlers | `BaseResponse` handles it automatically |
