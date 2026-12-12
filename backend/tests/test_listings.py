from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.seed import seed_listings, seed_users
from app.models.listing import Listing


def test_seed_listings_is_idempotent(db_session: Session) -> None:
    users = seed_users(db_session)
    first = seed_listings(db_session, users)
    second = seed_listings(db_session, users)
    assert len(first) == 12
    assert len(second) == 12
    assert db_session.query(Listing).count() == 12


def test_list_listings_returns_paginated_results(client: TestClient) -> None:
    response = client.get("/api/listings?page=1&page_size=5")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 12
    assert len(data["items"]) == 5
    assert data["page"] == 1
    assert data["page_size"] == 5
    assert data["total_pages"] == 3


def test_list_listings_filters_by_location(client: TestClient) -> None:
    response = client.get("/api/listings?location=Kyoto")
    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) == 1
    assert items[0]["city"] == "Kyoto"


def test_list_listings_filters_by_price_and_guests(client: TestClient) -> None:
    response = client.get("/api/listings?min_price_cents=20000&max_price_cents=35000&guests=4")
    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) > 0
    for item in items:
        assert 20000 <= item["price_per_night_cents"] <= 35000
        assert item["max_guests"] >= 4


def test_list_listings_rejects_inverted_price_range(client: TestClient) -> None:
    response = client.get("/api/listings?min_price_cents=40000&max_price_cents=10000")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_PRICE_FILTER"
