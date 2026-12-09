"""FastAPI auth dependencies.

`JWTBearer` accepts a Supabase user token (`Authorization: Bearer ...`), or a
matching `X-Internal-Token` header for system-to-system calls. The decoded
claims are stored on `request.state.user`.
"""

import hmac
from typing import Optional

from fastapi import HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from auth.auth_handler import AuthError, decode_jwt
from config.base import settings


class JWTBearer(HTTPBearer):
    def __init__(self, auto_error: bool = False):
        super().__init__(auto_error=auto_error)

    async def __call__(self, request: Request) -> Optional[dict]:
        internal = request.headers.get("X-Internal-Token")
        if internal and settings.INTERNAL_API_TOKEN and hmac.compare_digest(
            internal, settings.INTERNAL_API_TOKEN
        ):
            request.state.user = {"role": "internal"}
            return request.state.user

        credentials: Optional[HTTPAuthorizationCredentials] = await super().__call__(request)
        if not credentials or credentials.scheme.lower() != "bearer":
            raise HTTPException(status_code=401, detail="Not authenticated")
        try:
            request.state.user = decode_jwt(credentials.credentials)
        except AuthError as error:
            raise HTTPException(status_code=401, detail=str(error)) from error
        return request.state.user
