import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import SessionLocal, init_db
from app.models.user import User, UserRole

logger = logging.getLogger(__name__)

DEMO_USERS: list[dict[str, object]] = [
    {
        "name": "Maya Patel",
        "email": "guest@example.com",
        "role": UserRole.GUEST.value,
        "avatar_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
        "bio": "Design enthusiast exploring cozy cabins and coastal retreats.",
        "is_superhost": False,
    },
    {
        "name": "Clara Bennett",
        "email": "clara.host@example.com",
        "role": UserRole.HOST.value,
        "avatar_url": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
        "bio": "Architect and Superhost sharing warm, thoughtfully restored homes.",
        "is_superhost": True,
    },
    {
        "name": "Daniel Morales",
        "email": "daniel.host@example.com",
        "role": UserRole.HOST.value,
        "avatar_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
        "bio": "Outdoor lover hosting mountain cabins and desert escapes.",
        "is_superhost": True,
    },
]


def seed_users(db: Session) -> dict[str, User]:
    """Idempotently create demo users and return them keyed by email."""
    users_by_email: dict[str, User] = {}
    for user_data in DEMO_USERS:
        email = str(user_data["email"])
        existing = db.scalar(select(User).where(User.email == email))
        if existing is None:
            existing = User(
                name=str(user_data["name"]),
                email=email,
                role=str(user_data["role"]),
                avatar_url=str(user_data["avatar_url"]),
                bio=str(user_data["bio"]),
                is_superhost=bool(user_data["is_superhost"]),
            )
            db.add(existing)
            db.flush()
        users_by_email[email] = existing
    db.commit()
    return users_by_email


def run_seed(db: Session | None = None) -> None:
    """Initialize schema and seed deterministic demo data."""
    init_db()
    owns_session = db is None
    session = db or SessionLocal()
    try:
        users = seed_users(session)
        logger.info("Seeded %d demo users.", len(users))
    finally:
        if owns_session:
            session.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    run_seed()
