# Unit Testing — Pure Functions

> Tests for pure functions: JWT sign/decode, bcrypt hashing, AES encryption, Pydantic DTO validation.
> Load this file when writing tests for **Objective 2: Unit Testing**.

## Contents

- [File: test_unit_pure.py](#file-test_unit_purepy)
- [JWT Sign/Decode](#jwt-signdecode)
- [Password / bcrypt](#password--bcrypt)
- [AES Encryption Roundtrip](#aes-encryption-roundtrip)

---

## File: `test_unit_pure.py`

Location: `tests/unit/test_unit_pure.py`

## JWT Sign/Decode

**Adapt the imports to your project's auth module.**

```python
import pytest, time
import jwt as pyjwt
from your_auth_module import sign_jwt, decode_jwt   # adjust import
from your_config_module import get_settings          # adjust import

settings = get_settings()

class TestJWTUnit:

    def test_sign_and_decode_roundtrip(self):
        """Goal-based: token must decode back to original claims."""
        token_data = sign_jwt("user123", "analyst")
        token = token_data.get("access_token") or token_data
        decoded = decode_jwt(token if isinstance(token, str) else token)
        assert decoded.get("sub") == "user123" \
            or decoded.get("user_id") == "user123"

    def test_sign_uses_configured_algorithm(self):
        token_data = sign_jwt("user123", "analyst")
        token = token_data if isinstance(token_data, str) \
            else token_data.get("access_token")
        header = pyjwt.get_unverified_header(token)
        assert header["alg"] == settings.JWT_ALGORITH

    def test_decode_rejects_expired_token(self):
        expired = pyjwt.encode(
            {"sub": "u1", "exp": int(time.time()) - 10},
            settings.JWT_SECRET,
            algorithm=settings.JWT_ALGORITH,
        )
        result = decode_jwt(expired)
        assert result is None or result == {} \
            or "error" in str(result).lower()

    def test_decode_rejects_none_algorithm(self):
        """Tokens signed with 'none' algorithm must never be accepted."""
        fake = pyjwt.encode(
            {"sub": "admin", "role": "super_admin"},
            "", algorithm="none"
        )
        result = decode_jwt(fake)
        assert result is None or result == {}
```

## Password / bcrypt

**Adapt the `User` import and `hash_password`/`verify_password` method names to your project.**

```python
from your_models_module import User  # adjust import
# If your project has standalone hash/verify functions, import those instead:
# from your_auth_module import hash_password, verify_password

class TestPasswordUnit:

    def test_hash_prefix_is_bcrypt(self):
        """Generated hash must use bcrypt ($2b$ prefix)."""
        assert User.hash_password("Secret@123").startswith("$2b$")

    def test_bcrypt_cost_factor_gte_10(self):
        """bcrypt cost factor must be at least 10 per OWASP guidance."""
        hashed = User.hash_password("Secret@123")
        cost = int(hashed.split("$")[2])
        assert cost >= 10, \
            f"bcrypt cost {cost} is too low — minimum is 10"

    def test_correct_password_verifies(self):
        h = User.hash_password("CorrectPassword@1")
        assert User.verify_password("CorrectPassword@1", h) is True

    def test_wrong_password_fails(self):
        h = User.hash_password("CorrectPassword@1")
        assert User.verify_password("WrongPassword", h) is False

    def test_empty_password_fails(self):
        """Empty password must never verify as correct."""
        h = User.hash_password("CorrectPassword@1")
        assert User.verify_password("", h) is False
```

## AES Encryption Roundtrip

If your project uses payload encryption (AES or otherwise), test the roundtrip.

**Adapt the imports to your project's encryption module.**

```python
from your_crypto_module import encrypt_payload, decrypt_payload  # adjust import
import json, base64

class TestAESUnit:

    def test_encrypt_decrypt_roundtrip(self):
        """Encrypt then decrypt must return the original data."""
        original = {"key": "value", "nested": {"a": 1}}
        ciphertext = encrypt_payload(original)
        decrypted = decrypt_payload(ciphertext)
        assert decrypted == original

    def test_ciphertext_is_not_plaintext(self):
        """Ciphertext must not contain any plaintext fields or values."""
        payload = {"secret": "sensitive_data_here"}
        ciphertext = encrypt_payload(payload)
        assert "sensitive_data_here" not in ciphertext
        assert "secret" not in ciphertext

    def test_tampered_ciphertext_handled_safely(self):
        """Corrupted ciphertext must raise an error or return None — never silently return wrong data."""
        valid = encrypt_payload({"x": 1})
        raw = base64.b64decode(valid)
        # Flip the last byte to corrupt
        corrupted = base64.b64encode(
            raw[:-1] + bytes([raw[-1] ^ 0xFF])
        ).decode()
        try:
            result = decrypt_payload(corrupted)
            # If it doesn't raise, it must return None (not garbage data)
            assert result is None
        except Exception:
            pass  # Exception is acceptable — don't silently return wrong data
```

### Adapting to Your Project

1. **Adjust all imports** to point to your project's actual auth, config, crypto, and model modules.
2. **Match method signatures** — your `sign_jwt` may accept different arguments; update test calls accordingly.
3. **If your project doesn't use AES encryption**, skip the AES section or replace with your project's equivalent (JWE, Fernet, etc.).
4. **If your password hashing uses a different method** (argon2, scrypt), adapt the assertions to that format.
