from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.seed import seed_listings, seed_users
from app.db.session import create_db_engine, get_db, init_db
from app.main import create_app


@pytest.fixture()
def test_engine(tmp_path: Path) -> Generator[Engine, None, None]:
    db_file = tmp_path / "test_airbnb.db"
    engine = create_db_engine(f"sqlite:///{db_file}")
    init_db(engine)
    yield engine
    engine.dispose()


@pytest.fixture()
def db_session(test_engine: Engine) -> Generator[Session, None, None]:
    testing_session_local = sessionmaker(
        bind=test_engine, autoflush=False, autocommit=False, expire_on_commit=False
    )
    session = testing_session_local()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def seeded_db(db_session: Session) -> Session:
    users = seed_users(db_session)
    seed_listings(db_session, users)
    return db_session


@pytest.fixture()
def client(seeded_db: Session) -> Generator[TestClient, None, None]:
    app = create_app()

    def _override_get_db() -> Generator[Session, None, None]:
        yield seeded_db

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
