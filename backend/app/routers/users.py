from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import CurrentUser, get_user_service
from app.schemas.user import UserResponse
from app.services.user_service import UserService

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("", response_model=list[UserResponse])
def list_demo_users(
    user_service: Annotated[UserService, Depends(get_user_service)],
) -> list[UserResponse]:
    users = user_service.list_users()
    return [UserResponse.model_validate(user) for user in users]


@router.get("/me", response_model=UserResponse)
def get_me(current_user: CurrentUser) -> UserResponse:
    return UserResponse.model_validate(current_user)
