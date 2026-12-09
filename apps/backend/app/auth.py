from dataclasses import dataclass

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from .supabase import SupabaseError, auth_user

bearer = HTTPBearer(auto_error=False)


@dataclass
class AuthContext:
    user: dict
    token: str


async def get_auth(
    credential: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> AuthContext:
    if credential is None:
        raise HTTPException(status_code=401, detail="Missing bearer token")
    try:
        user = await auth_user(credential.credentials)
    except SupabaseError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc
    return AuthContext(user=user, token=credential.credentials)


async def get_user(auth: AuthContext = Depends(get_auth)) -> dict:
    return auth.user
