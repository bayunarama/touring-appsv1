import asyncio
from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from ..auth import AuthContext, get_auth
from ..services import first, ride_rows
from ..supabase import rest

router = APIRouter()


async def profile_payload(auth: AuthContext, rides: list[dict] | None = None) -> dict:
    user_id = auth.user["id"]
    token = auth.token
    profile_task = rest(
        f"profiles?select=username,name,avatar_url,city,created_at&id=eq.{user_id}",
        token,
    )
    settings_task = rest(f"user_settings?select=*&user_id=eq.{user_id}", token)
    bike_task = rest(
        f"bikes?select=model,year,odometer_km,is_primary&user_id=eq.{user_id}"
        "&order=is_primary.desc&limit=1",
        token,
    )
    if rides is None:
        profile, settings, bike, rides = await asyncio.gather(
            profile_task, settings_task, bike_task, ride_rows(token, user_id, 50)
        )
    else:
        profile, settings, bike = await asyncio.gather(profile_task, settings_task, bike_task)
    profile = first(profile) or {}
    settings = first(settings) or {}
    bike = first(bike)
    meta = auth.user.get("user_metadata") or {}
    total_seconds = sum(int(r["duration_s"] or 0) for r in rides)
    total_meters = sum(int(r["distance_m"] or 0) for r in rides)
    return {
        "profile": {
            "id": user_id,
            "email": auth.user.get("email"),
            "name": profile.get("name") or meta.get("name") or auth.user.get("email"),
            "username": profile.get("username") or meta.get("username"),
            "avatar_url": profile.get("avatar_url"),
            "city": profile.get("city"),
            "created_at": profile.get("created_at"),
        },
        "settings": settings,
        "bike": bike,
        "stats": {
            "tours": len(rides),
            "distance_km": round(total_meters / 1000, 1),
            "hours": round(total_seconds / 3600, 1),
        },
    }


@router.get("/me")
async def me(auth: AuthContext = Depends(get_auth)) -> dict:
    return await profile_payload(auth)


@router.get("/home")
async def home(auth: AuthContext = Depends(get_auth)) -> dict:
    rides = await ride_rows(auth.token, auth.user["id"], 50)
    data = await profile_payload(auth, rides)
    now = datetime.now(timezone.utc)
    month = []
    for ride in rides:
        try:
            started = datetime.fromisoformat(str(ride["started_at"]).replace("Z", "+00:00"))
        except ValueError:
            continue
        if started.year == now.year and started.month == now.month:
            month.append(ride)
    data["month"] = {
        "tours": len(month),
        "distance_km": round(sum(int(r["distance_m"] or 0) for r in month) / 1000, 1),
        "seconds": sum(int(r["duration_s"] or 0) for r in month),
    }
    data["recent"] = rides[:3]
    return data
