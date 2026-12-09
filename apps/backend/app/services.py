from typing import Any

from .supabase import rest


def first(value: Any) -> Any:
    if isinstance(value, list):
        return value[0] if value else None
    return value


async def ride_rows(token: str, user_id: str, limit: int = 50) -> list[dict]:
    rows = await rest(
        "ride_participants?select=ride_id,distance_m,moving_s,joined_at,"
        "rides(id,started_at,ended_at,duration_s,moving_s,distance_m,avg_speed_kmh,max_speed_kmh,rooms(id,name))"
        f"&user_id=eq.{user_id}&order=joined_at.desc&limit={limit}",
        token,
    )
    result: list[dict] = []
    for row in rows or []:
        ride = row.get("rides") or {}
        room = ride.get("rooms") or {}
        result.append(
            {
                "id": row.get("ride_id"),
                "room_id": room.get("id"),
                "room_name": room.get("name") or "Touring",
                "started_at": ride.get("started_at") or row.get("joined_at"),
                "ended_at": ride.get("ended_at"),
                "duration_s": ride.get("duration_s") or row.get("moving_s") or 0,
                "distance_m": ride.get("distance_m") or row.get("distance_m") or 0,
                "moving_s": row.get("moving_s") or ride.get("moving_s") or 0,
                "avg_speed_kmh": ride.get("avg_speed_kmh") or 0,
                "max_speed_kmh": ride.get("max_speed_kmh") or 0,
            }
        )
    return result
