from collections.abc import Generator
from typing import Any

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.db.base import Base


def create_db_engine(database_url: str) -> Engine:
    """Create a SQLAlchemy engine with SQLite foreign-key enforcement enabled."""
    is_sqlite = database_url.startswith("sqlite")
    connect_args: dict[str, Any] = {"check_same_thread": False} if is_sqlite else {}
    engine = create_engine(database_url, connect_args=connect_args, future=True)

    if is_sqlite:

        @event.listens_for(engine, "connect")
        def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


settings = get_settings()
engine = create_db_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def _ensure_sqlite_columns(target_engine: Engine) -> None:
    """Apply lightweight MVP column additions for existing local SQLite databases."""
    if not str(target_engine.url).startswith("sqlite"):
        return
    with target_engine.begin() as conn:
        columns = {row[1] for row in conn.exec_driver_sql("PRAGMA table_info(users)").fetchall()}
        if "password_hash" not in columns:
            conn.exec_driver_sql(
                "ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT ''"
            )


def init_db(target_engine: Engine | None = None) -> None:
    """Create all database tables for the MVP schema if they do not exist."""
    import app.models  # noqa: F401  Ensure ORM metadata is registered before create_all.

    resolved_engine = target_engine or engine
    Base.metadata.create_all(bind=resolved_engine)
    _ensure_sqlite_columns(resolved_engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a request-scoped SQLAlchemy session and close it on exit."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
