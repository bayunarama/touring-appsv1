from typing import Any, Optional

from pydantic import BaseModel

from models.metadata import MetadataFailed, MetadataSuccess


class BaseResponse(BaseModel):
    data: Optional[Any] = None
    metaData: MetadataSuccess


class BaseResponseFailed(BaseModel):
    data: Optional[Any] = None
    metaData: MetadataFailed
