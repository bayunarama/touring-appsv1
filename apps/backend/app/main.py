from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .routers import me, push, rides, rooms, routes, settings as settings_router, voice
from .supabase import SupabaseError

app = FastAPI(title="RideMate API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(SupabaseError)
async def supabase_error_handler(_, exc: SupabaseError):
    return JSONResponse(status_code=exc.status, content={"detail": exc.detail})


@app.get("/health")
async def health() -> dict:
    return {"ok": True, "supabase": bool(settings.supabase_url and settings.supabase_anon_key)}


app.include_router(me.router, prefix="/api", tags=["me"])
app.include_router(rooms.router, prefix="/api", tags=["rooms"])
app.include_router(rides.router, prefix="/api", tags=["rides"])
app.include_router(routes.router, prefix="/api", tags=["routes"])
app.include_router(settings_router.router, prefix="/api", tags=["settings"])
app.include_router(voice.router, prefix="/api", tags=["voice"])
app.include_router(push.router, prefix="/api", tags=["push"])
