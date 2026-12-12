from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import get_auth_service
from app.schemas.auth import LoginRequest, LoginResponse, LogoutResponse
from app.schemas.user import UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> LoginResponse:
    user = auth_service.login(
        email=payload.email,
        password=payload.password,
        expected_role=payload.expected_role,
    )
    return LoginResponse(
        user=UserResponse.model_validate(user),
        message=f"Welcome back, {user.name}.",
    )


@router.post("/logout", response_model=LogoutResponse)
def logout() -> LogoutResponse:
    return LogoutResponse(message="Logged out successfully.")
