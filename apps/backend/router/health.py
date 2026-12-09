import os
from time import time

from fastapi import APIRouter

from config.base import settings
from models.base_response import BaseResponse
from models.metadata import MetadataSuccess
from util.helper import get_execution_time, is_include_schema, router_param_builder

tag = os.path.splitext(os.path.basename(os.path.abspath(__file__)))[0]
router = APIRouter(**router_param_builder(tag, jwt=False))


@router.get("/get-one", include_in_schema=is_include_schema(tag, "get-one"))
def get_one():
    start_time = time()
    return BaseResponse(
        data={
            "app": settings.APP_NAME,
            "env": settings.APP_ENV,
            "supabase_configured": bool(settings.SUPABASE_URL and settings.SUPABASE_JWT_SECRET),
        },
        metaData=MetadataSuccess(execution_time=get_execution_time(start_time)),
    )
