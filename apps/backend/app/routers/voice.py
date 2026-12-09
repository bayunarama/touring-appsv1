import time

import jwt
from fastapi import APIRouter, Depends, HTTPException

from ..auth import AuthContext, get_auth
from ..config import settings
from ..schemas import VoiceToken

router = APIRouter()


@router.post("/voice/token")
async def voice_token(body: VoiceToken, auth: AuthContext = Depends(get_auth)) -> dict:
    if not (settings.livekit_url and settings.livekit_api_key and settings.livekit_api_secret):
        raise HTTPException(status_code=503, detail="LiveKit is not configured")
    now = int(time.time())
    meta = auth.user.get("user_metadata") or {}
    payload = {
        "exp": now + 6 * 60 * 60,
        "nbf": now - 10,
        "iss": settings.livekit_api_key,
        "sub": auth.user["id"],
        "name": meta.get("name") or auth.user.get("email") or "Rider",
        "video": {
            "room": body.room,
            "roomJoin": True,
            "canPublish": True,
            "canSubscribe": True,
            "canPublishData": True,
        },
    }
    token = jwt.encode(payload, settings.livekit_api_secret, algorithm="HS256")
    return {"token": token, "url": settings.livekit_url}
