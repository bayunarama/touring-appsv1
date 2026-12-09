from fastapi import APIRouter, Depends, HTTPException

from ..auth import AuthContext, get_auth
from ..schemas import CreateRoom, JoinRoom
from ..services import first
from ..supabase import rest, rpc

router = APIRouter()


@router.get("/rooms")
async def list_rooms(auth: AuthContext = Depends(get_auth)) -> list:
    rows = await rest(
        "room_members?select=room_id,joined_at,left_at,"
        "rooms(id,name,code,status,visibility,max_members,created_at,ended_at)"
        f"&user_id=eq.{auth.user['id']}&order=joined_at.desc&limit=30",
        auth.token,
    )
    seen = set()
    rooms = []
    for row in rows or []:
        room = row.get("rooms")
        if not room or room["id"] in seen:
            continue
        seen.add(room["id"])
        rooms.append(room)
    return rooms


@router.get("/rooms/{room_id}")
async def room_details(room_id: str, auth: AuthContext = Depends(get_auth)) -> dict:
    return await rpc("room_details", auth.token, {"p_room": room_id})


@router.post("/rooms")
async def create_room(body: CreateRoom, auth: AuthContext = Depends(get_auth)) -> dict:
    payload = {
        "p_name": body.name,
        "p_max_members": body.max_members,
        "p_alert_distance": body.alert_distance_m,
        "p_alert_delay": body.alert_delay_s,
        "p_points": [point.model_dump() for point in body.points],
    }
    return await rpc("create_room", auth.token, payload)


@router.post("/rooms/join")
async def join_room(body: JoinRoom, auth: AuthContext = Depends(get_auth)) -> dict:
    room = await rpc("join_room_by_code", auth.token, {"p_code": body.code.upper()})
    room = first(room)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return await rpc("room_details", auth.token, {"p_room": room["id"]})


@router.get("/rooms/{room_id}/ride")
async def room_active_ride(room_id: str, auth: AuthContext = Depends(get_auth)) -> dict:
    rows = await rest(
        "rides?select=id,room_id,started_at,status"
        f"&room_id=eq.{room_id}&status=eq.active"
        "&order=started_at.desc&limit=1",
        auth.token,
    )
    return first(rows) or {}


@router.post("/rooms/{room_id}/start")
async def start_ride(room_id: str, auth: AuthContext = Depends(get_auth)) -> dict:
    ride_rows = await rest(
        "rides",
        auth.token,
        "POST",
        {"room_id": room_id},
        "return=representation",
    )
    ride = first(ride_rows)
    if not ride:
        raise HTTPException(status_code=400, detail="Could not create ride")

    await rest(
        "ride_participants",
        auth.token,
        "POST",
        {"ride_id": ride["id"], "user_id": auth.user["id"]},
        "return=representation",
    )
    await rest(
        f"rooms?id=eq.{room_id}",
        auth.token,
        "PATCH",
        {"status": "active", "started_at": ride.get("started_at")},
        "return=representation",
    )
    details = await rpc("room_details", auth.token, {"p_room": room_id})
    return {"ride": ride, "room": details}
