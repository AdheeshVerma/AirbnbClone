from app.core.errors import ForbiddenError, UnauthorizedError
from app.core.security import verify_password
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository


class AuthService:
    """Mock authentication service supporting login verification and logout."""

    def __init__(self, user_repository: UserRepository) -> None:
        self._users = user_repository

    def login(
        self,
        *,
        email: str,
        password: str,
        expected_role: UserRole | None = None,
    ) -> User:
        normalized_email = email.strip().lower()
        user = self._users.get_by_email(normalized_email)
        if user is None or not verify_password(password, user.password_hash):
            raise UnauthorizedError(
                "Invalid email or password. Please check the demo credentials and try again.",
                code="INVALID_CREDENTIALS",
            )
        if expected_role is not None and user.role != expected_role.value:
            raise ForbiddenError(
                f"This account is registered as a {user.role}. Switch tab to log in.",
                code="ROLE_MISMATCH",
            )
        return user
