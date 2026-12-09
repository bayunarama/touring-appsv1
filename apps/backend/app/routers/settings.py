from fastapi import APIRouter, Depends

from ..auth import AuthContext, get_auth
from ..schemas import SettingsUpdate
from ..services import first
from ..supabase import rest

router = APIRouter()


@router.get("/settings")
async def get_settings(auth: AuthContext = Depends(get_auth)) -> dict:
    return first(
        await rest(f"user_settings?select=*&user_id=eq.{auth.user['id']}", auth.token)
    ) or {}


@router.put("/settings")
async def update_settings(
    body: SettingsUpdate,
    auth: AuthContext = Depends(get_auth),
) -> dict:
    patch = {key: value for key, value in body.model_dump().items() if value is not None}
    if not patch:
        return await get_settings(auth)
    rows = await rest(
        f"user_settings?user_id=eq.{auth.user['id']}",
        auth.token,
        "PATCH",
        patch,
        "return=representation",
    )
    return first(rows) or {}


@router.get("/emergency-contacts")
async def emergency_contacts(auth: AuthContext = Depends(get_auth)) -> list:
    return await rest(
        "emergency_contacts?select=id,name,phone,relation"
        f"&user_id=eq.{auth.user['id']}&order=created_at.asc",
        auth.token,
    )
