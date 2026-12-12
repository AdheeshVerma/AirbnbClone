from app.core.errors import NotFoundError
from app.models.user import User
from app.repositories.user_repository import UserRepository


class UserService:
    """Use cases for mock identity lookup and health verification."""

    def __init__(self, user_repository: UserRepository) -> None:
        self._users = user_repository

    def list_users(self) -> list[User]:
        return self._users.list_all()

    def get_user_or_fail(self, user_id: int) -> User:
        user = self._users.get_by_id(user_id)
        if user is None:
            raise NotFoundError("User not found.", code="USER_NOT_FOUND")
        return user

    def resolve_current_user(self, *, user_id: int | None, default_email: str) -> User:
        """Resolve the mock active user from request header or configured default."""
        if user_id is not None:
            return self.get_user_or_fail(user_id)
        user = self._users.get_by_email(default_email)
        if user is not None:
            return user
        users = self._users.list_all()
        if users:
            return users[0]
        raise NotFoundError(
            "No demo users found. Run the seed script first.",
            code="USER_NOT_FOUND",
        )

    def check_database_health(self) -> bool:
        return self._users.ping()
