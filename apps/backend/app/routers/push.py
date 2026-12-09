import json

from fastapi import APIRouter, Depends, HTTPException
from pywebpush import WebPushException, webpush

from ..auth import AuthContext, get_auth
from ..config import settings
from ..schemas import PushSubscribe
from ..supabase import rest

router = APIRouter()


@router.post("/push/subscribe")
async def subscribe(body: PushSubscribe, auth: AuthContext = Depends(get_auth)) -> dict:
    await rest(
        "push_tokens?on_conflict=user_id,token",
        auth.token,
        "POST",
        {
            "user_id": auth.user["id"],
            "platform": "web",
            "token": json.dumps(body.subscription),
        },
        "resolution=merge-duplicates,return=representation",
    )
    return {"ok": True}


@router.post("/push/test")
async def test_push(auth: AuthContext = Depends(get_auth)) -> dict:
    if not (settings.vapid_private_key and settings.vapid_public_key):
        raise HTTPException(status_code=503, detail="VAPID keys are not configured")
    rows = await rest(
        f"push_tokens?select=token&user_id=eq.{auth.user['id']}&platform=eq.web",
        auth.token,
    )
    sent = 0
    for row in rows or []:
        try:
            webpush(
                subscription_info=json.loads(row["token"]),
                data=json.dumps(
                    {
                        "title": "RideMate",
                        "body": "Notifikasi tes dari grup touringmu",
                        "url": "/",
                    }
                ),
                vapid_private_key=settings.vapid_private_key,
                vapid_claims={"sub": settings.vapid_subject},
            )
            sent += 1
        except WebPushException:
            continue
    return {"sent": sent}
