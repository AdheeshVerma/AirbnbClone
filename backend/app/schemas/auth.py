from pydantic import BaseModel, Field

from app.models.user import UserRole
from app.schemas.user import UserResponse


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=128)
    expected_role: UserRole | None = None


class LoginResponse(BaseModel):
    user: UserResponse
    message: str


class LogoutResponse(BaseModel):
    message: str
