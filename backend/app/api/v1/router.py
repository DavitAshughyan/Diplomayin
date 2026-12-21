from fastapi import APIRouter

from app.api.v1.a0 import router as a0_router
from app.api.v1.a1 import router as a1_router
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router

router = APIRouter(prefix="/api/v1")
router.include_router(auth_router)
router.include_router(users_router)
router.include_router(a0_router)
router.include_router(a1_router)


@router.get("/ping")
async def ping():
    return {"message": "pong"}
