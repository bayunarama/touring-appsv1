from time import time
from typing import Any, Dict

from fastapi import Depends

from config.base import settings


def router_param_builder(tag: str, jwt: bool = True) -> Dict[str, Any]:
    """Standard APIRouter kwargs: `/<tag>` prefix, tag, and JWT protection by default."""
    params: Dict[str, Any] = {"prefix": f"/{tag}", "tags": [tag]}
    if jwt:
        from auth.auth_bearer import JWTBearer

        params["dependencies"] = [Depends(JWTBearer())]
    return params


def is_include_schema(tag: str, endpoint: str) -> bool:
    """Whether an endpoint is exposed, per ENABLED_ROUTERS (empty = everything)."""
    active = settings.active_routers
    if not active:
        return True
    if tag not in active:
        return False
    endpoints = active[tag]
    return endpoints is None or endpoint in endpoints


def get_execution_time(start_time: float) -> float:
    return round(time() - start_time, 4)
