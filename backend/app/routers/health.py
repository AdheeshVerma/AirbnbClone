from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import AppSettings, get_user_service
from app.schemas.common import HealthResponse
from app.services.user_service import UserService

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(
    settings: AppSettings,
    user_service: Annotated[UserService, Depends(get_user_service)],
) -> HealthResponse:
    db_ok = user_service.check_database_health()
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        environment=settings.environment,
        database="connected" if db_ok else "disconnected",
    )
