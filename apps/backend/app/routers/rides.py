from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from ..auth import AuthContext, get_auth
from ..schemas import EndRide
from ..services import first, ride_rows
from ..supabase import rest

router = APIRouter()


@router.get("/rides")
async def history(auth: AuthContext = Depends(get_auth)) -> list:
    return await ride_rows(auth.token, auth.user["id"], 50)


@router.post("/rides/{ride_id}/end")
async def end_ride(
    ride_id: str,
    body: EndRide,
    auth: AuthContext = Depends(get_auth),
) -> dict:
    rows = await rest(
        f"rides?select=id,room_id,started_at&id=eq.{ride_id}",
        auth.token,
    )
    ride = first(rows)
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")

    ended_at = datetime.now(timezone.utc)
    duration = body.duration_s
    if duration <= 0 and ride.get("started_at"):
        try:
            started = datetime.fromisoformat(str(ride["started_at"]).replace("Z", "+00:00"))
            duration = max(0, int((ended_at - started).total_seconds()))
        except ValueError:
            duration = 0
    moving = body.moving_s or duration
    avg = round((body.distance_m / 1000) / (duration / 3600), 1) if duration > 0 else 0

    await rest(
        f"rides?id=eq.{ride_id}",
        auth.token,
        "PATCH",
        {
            "status": "ended",
            "ended_at": ended_at.isoformat(),
            "distance_m": body.distance_m,
            "duration_s": duration,
            "moving_s": moving,
            "avg_speed_kmh": avg,
            "max_speed_kmh": body.max_speed_kmh or None,
        },
        "return=representation",
    )
    await rest(
        f"ride_participants?ride_id=eq.{ride_id}&user_id=eq.{auth.user['id']}",
        auth.token,
        "PATCH",
        {"distance_m": body.distance_m, "moving_s": moving, "left_at": ended_at.isoformat()},
        "return=representation",
    )
    if ride.get("room_id"):
        await rest(
            f"rooms?id=eq.{ride['room_id']}",
            auth.token,
            "PATCH",
            {"status": "ended", "ended_at": ended_at.isoformat()},
            "return=representation",
        )
    return {
        "id": ride_id,
        "distance_m": body.distance_m,
        "duration_s": duration,
        "moving_s": moving,
        "avg_speed_kmh": avg,
        "max_speed_kmh": body.max_speed_kmh,
    }
