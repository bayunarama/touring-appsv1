import math
from typing import Optional

from pydantic import BaseModel


class Pagination(BaseModel):
    size: int
    total_data: int
    total_pages: int

    @staticmethod
    def count_total_pages(size: int, total_data: int) -> "Pagination":
        total_pages = math.ceil(total_data / size) if size > 0 else 0
        return Pagination(size=size, total_data=total_data, total_pages=total_pages)


class MetadataSuccess(BaseModel):
    status: str = "success"
    execution_time: float
    pagination: Optional[Pagination] = None


class MetadataFailed(BaseModel):
    status: str = "failed"
    execution_time: float
    message: str
