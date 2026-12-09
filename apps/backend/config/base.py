"""Application settings.

Every value comes from `.env` (see `.env.example`) or the process environment.
Use `settings.X` everywhere; never call `os.getenv` directly.
"""

from pathlib import Path
from typing import Dict, List, Optional

from pydantic.v1 import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent


class BaseSetting(BaseSettings):
    APP_NAME: str = "RideTogether API"
    APP_ENV: str = "development"

    # Comma-separated router names; empty means every router in ROUTER_MODULES.
    # A router may limit its exposed endpoints: "health,room[get-all:get-one]".
    ENABLED_ROUTERS: str = ""

    # Comma-separated origins allowed by CORS (the web dev server by default).
    CORS_ORIGINS: str = "http://localhost:54729,http://127.0.0.1:54729"

    MAX_THREADS_WORKERS: int = 64

    # Supabase (filled from supabase-init's credentials.env). Optional so the
    # API can boot before Supabase is set up; features that need it check first.
    SUPABASE_URL: Optional[str] = None
    SUPABASE_ANON_KEY: Optional[str] = None
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None
    SUPABASE_JWT_SECRET: Optional[str] = None
    SUPABASE_DB_URL: Optional[str] = None

    # Shared secret for system-to-system calls (X-Internal-Token header).
    INTERNAL_API_TOKEN: Optional[str] = None

    JWT_ALGORITHM: str = "HS256"

    class Config:
        env_file = BASE_DIR / ".env"
        env_file_encoding = "utf-8"

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def active_routers(self) -> Dict[str, Optional[List[str]]]:
        """Parse ENABLED_ROUTERS into {router: [endpoints] or None (all)}."""
        result: Dict[str, Optional[List[str]]] = {}
        for raw in _split_top_level(self.ENABLED_ROUTERS):
            if "[" in raw and raw.endswith("]"):
                name, endpoints = raw[:-1].split("[", 1)
                result[name.strip()] = [e.strip() for e in endpoints.split(":") if e.strip()]
            else:
                result[raw.strip()] = None
        return result


def _split_top_level(value: str) -> List[str]:
    parts, depth, current = [], 0, ""
    for char in value:
        if char == "[":
            depth += 1
        elif char == "]":
            depth -= 1
        if char == "," and depth == 0:
            if current.strip():
                parts.append(current.strip())
            current = ""
        else:
            current += char
    if current.strip():
        parts.append(current.strip())
    return parts


settings = BaseSetting()
