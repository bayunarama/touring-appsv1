"""Verify Supabase-issued access tokens (HS256, signed with SUPABASE_JWT_SECRET)."""

from typing import Any, Dict

import jwt

from config.base import settings


class AuthError(Exception):
    pass


def decode_jwt(token: str) -> Dict[str, Any]:
    if not settings.SUPABASE_JWT_SECRET:
        raise AuthError("Authentication is not configured (SUPABASE_JWT_SECRET is empty)")
    try:
        return jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],  # never accept "none"
            audience="authenticated",
            options={"require": ["exp", "sub"]},
        )
    except jwt.ExpiredSignatureError as error:
        raise AuthError("Token expired") from error
    except jwt.InvalidTokenError as error:
        raise AuthError("Invalid token") from error
