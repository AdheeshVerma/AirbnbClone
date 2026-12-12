from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.seed import seed_users
from app.models.user import User
from app.schemas.booking import BookingCreate


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"] == "connected"


def test_sqlite_foreign_keys_enabled(db_session: Session) -> None:
    result = db_session.execute(text("PRAGMA foreign_keys")).scalar()
    assert result == 1


def test_seed_users_is_idempotent(db_session: Session) -> None:
    first = seed_users(db_session)
    second = seed_users(db_session)
    assert set(first.keys()) == set(second.keys())
    count = db_session.query(User).count()
    assert count == len(first)


def test_get_current_user_defaults_to_guest(client: TestClient) -> None:
    response = client.get("/api/users/me")
    assert response.status_code == 200
    assert response.json()["email"] == "guest@example.com"


def test_get_current_user_with_invalid_header_returns_422(client: TestClient) -> None:
    response = client.get("/api/users/me", headers={"X-User-Id": "abc"})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_USER_HEADER"


def test_get_current_user_missing_id_returns_404(client: TestClient) -> None:
    response = client.get("/api/users/me", headers={"X-User-Id": "9999"})
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "USER_NOT_FOUND"


def test_booking_schema_rejects_invalid_date_range() -> None:
    with pytest.raises(ValueError, match="Check-out date must be after check-in date"):
        BookingCreate(
            listing_id=1,
            check_in=date(2027, 1, 10),
            check_out=date(2027, 1, 10),
            guests=2,
        )
