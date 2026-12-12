from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.user import UserRole


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: UserRole
    avatar_url: str | None = None
    bio: str | None = None
    is_superhost: bool


class UserResponse(UserPublic):
    created_at: datetime
