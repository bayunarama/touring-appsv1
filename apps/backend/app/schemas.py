from typing import Any

from pydantic import BaseModel, Field


class GeoPoint(BaseModel):
    name: str
    address: str | None = None
    mapbox_id: str | None = None
    lng: float
    lat: float


class CreateRoom(BaseModel):
    name: str = Field(default="Sunrise Run", max_length=60)
    max_members: int = Field(default=8, ge=2, le=20)
    alert_distance_m: int = Field(default=2000, ge=200, le=10000)
    alert_delay_s: int = Field(default=60, ge=10, le=600)
    points: list[GeoPoint] = Field(default_factory=list)


class JoinRoom(BaseModel):
    code: str = Field(min_length=6, max_length=6)


class EndRide(BaseModel):
    distance_m: int = 0
    duration_s: int = 0
    moving_s: int = 0
    max_speed_kmh: float = 0


class SettingsUpdate(BaseModel):
    alert_distance_m: int | None = Field(default=None, ge=200, le=10000)
    alert_delay_s: int | None = Field(default=None, ge=10, le=600)
    notify_sound: bool | None = None
    notify_vibrate: bool | None = None
    notify_banner: bool | None = None
    share_location: bool | None = None
    save_history: bool | None = None
    voice_autojoin: bool | None = None
    noise_suppression: bool | None = None


class VoiceToken(BaseModel):
    room: str = Field(min_length=1, max_length=64)


class PushSubscribe(BaseModel):
    subscription: dict[str, Any]
