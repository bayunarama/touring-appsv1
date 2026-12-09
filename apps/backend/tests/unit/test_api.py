import time

import jwt
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from api import app
from auth.auth_handler import AuthError, decode_jwt
from config.base import settings

SECRET = "test-secret-at-least-32-characters-long"


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


class TestHealth:
    async def test_health_is_public(self, client):
        response = await client.get("/health/get-one")
        assert response.status_code == 200
        body = response.json()
        assert body["data"]["app"] == settings.APP_NAME
        assert body["metaData"]["status"] == "success"
        assert "execution_time" in body["metaData"]


class TestJWT:
    @pytest.fixture(autouse=True)
    def _secret(self, monkeypatch):
        monkeypatch.setattr(settings, "SUPABASE_JWT_SECRET", SECRET)

    def _token(self, **overrides):
        claims = {"sub": "user-1", "aud": "authenticated", "exp": int(time.time()) + 60}
        claims.update(overrides)
        return jwt.encode(claims, SECRET, algorithm="HS256")

    def test_valid_token(self):
        assert decode_jwt(self._token())["sub"] == "user-1"

    def test_expired_token(self):
        with pytest.raises(AuthError):
            decode_jwt(self._token(exp=int(time.time()) - 10))

    def test_none_algorithm_rejected(self):
        unsigned = jwt.encode(
            {"sub": "x", "aud": "authenticated", "exp": int(time.time()) + 60}, None, algorithm="none"
        )
        with pytest.raises(AuthError):
            decode_jwt(unsigned)
