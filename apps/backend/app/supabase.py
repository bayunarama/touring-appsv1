from typing import Any

import httpx

from .config import settings


class SupabaseError(Exception):
    def __init__(self, status: int, detail: str) -> None:
        super().__init__(detail)
        self.status = status
        self.detail = detail


def _headers(token: str, prefer: str | None = None) -> dict[str, str]:
    headers = {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    if prefer:
        headers["Prefer"] = prefer
    return headers


async def auth_user(token: str) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.get(
            f"{settings.supabase_url}/auth/v1/user",
            headers=_headers(token),
        )
    if response.status_code != 200:
        raise SupabaseError(response.status_code, response.text)
    return response.json()


async def rest(
    path: str,
    token: str,
    method: str = "GET",
    body: Any = None,
    prefer: str | None = None,
) -> Any:
    async with httpx.AsyncClient(timeout=25) as client:
        response = await client.request(
            method,
            f"{settings.supabase_url}/rest/v1/{path}",
            headers=_headers(token, prefer),
            json=body,
        )
    if response.status_code >= 400:
        raise SupabaseError(response.status_code, response.text)
    if not response.content:
        return []
    return response.json()


async def rpc(name: str, token: str, payload: dict[str, Any]) -> Any:
    return await rest(f"rpc/{name}", token, "POST", payload)
