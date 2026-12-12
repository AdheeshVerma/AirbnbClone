from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.models.user import User


class UserRepository:
    """SQLAlchemy data access for User entities."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_id(self, user_id: int) -> User | None:
        return self._db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        stmt = select(User).where(User.email == email)
        return self._db.scalar(stmt)

    def list_all(self) -> list[User]:
        stmt = select(User).order_by(User.id.asc())
        return list(self._db.scalars(stmt).all())

    def create(self, user: User) -> User:
        self._db.add(user)
        self._db.commit()
        self._db.refresh(user)
        return user

    def ping(self) -> bool:
        self._db.execute(text("SELECT 1"))
        return True
