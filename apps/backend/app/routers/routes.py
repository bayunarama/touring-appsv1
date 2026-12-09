from fastapi import APIRouter, Depends

from ..auth import AuthContext, get_auth
from ..supabase import rest

router = APIRouter()


@router.get("/routes")
async def list_routes(auth: AuthContext = Depends(get_auth)) -> list:
    return await rest(
        "routes?select=id,name,region,distance_m,elevation_m,popularity,one_way"
        "&order=popularity.desc&limit=50",
        auth.token,
    )
