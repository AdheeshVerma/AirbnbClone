from datetime import date, timedelta

from fastapi.testclient import TestClient


def _first_listing(client: TestClient) -> dict[str, object]:
    response = client.get("/api/listings?page=1&page_size=1")
    assert response.status_code == 200
    return dict(response.json()["items"][0])


def test_create_booking_calculates_server_pricing(client: TestClient) -> None:
    listing = _first_listing(client)
    check_in = date.today() + timedelta(days=10)
    check_out = check_in + timedelta(days=3)

    response = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": check_in.isoformat(),
            "check_out": check_out.isoformat(),
            "guests": 2,
        },
    )
    assert response.status_code == 201
    data = response.json()
    expected_subtotal = int(str(listing["price_per_night_cents"])) * 3
    expected_cleaning = int(str(listing["cleaning_fee_cents"]))
    expected_service = (expected_subtotal * 1200 + 5000) // 10000
    assert data["nights"] == 3
    assert data["subtotal_cents"] == expected_subtotal
    assert data["cleaning_fee_cents"] == expected_cleaning
    assert data["service_fee_cents"] == expected_service
    assert data["total_price_cents"] == expected_subtotal + expected_cleaning + expected_service
    assert data["status"] == "confirmed"


def test_overlapping_booking_returns_409(client: TestClient) -> None:
    listing = _first_listing(client)
    start = date.today() + timedelta(days=20)
    end = start + timedelta(days=4)

    first = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert first.status_code == 201

    overlap = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": (start + timedelta(days=2)).isoformat(),
            "check_out": (end + timedelta(days=2)).isoformat(),
            "guests": 1,
        },
    )
    assert overlap.status_code == 409
    assert overlap.json()["error"]["code"] == "BOOKING_CONFLICT"


def test_adjacent_booking_is_allowed(client: TestClient) -> None:
    listing = _first_listing(client)
    start = date.today() + timedelta(days=30)
    middle = start + timedelta(days=3)
    end = middle + timedelta(days=3)

    first = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": start.isoformat(),
            "check_out": middle.isoformat(),
            "guests": 1,
        },
    )
    assert first.status_code == 201

    adjacent = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": middle.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert adjacent.status_code == 201


def test_booking_rejects_past_check_in(client: TestClient) -> None:
    listing = _first_listing(client)
    yesterday = date.today() - timedelta(days=1)
    tomorrow = date.today() + timedelta(days=1)

    response = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": yesterday.isoformat(),
            "check_out": tomorrow.isoformat(),
            "guests": 1,
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "PAST_CHECK_IN"


def test_booking_rejects_guest_count_over_capacity(client: TestClient) -> None:
    listing = _first_listing(client)
    start = date.today() + timedelta(days=40)
    end = start + timedelta(days=2)
    too_many_guests = int(str(listing["max_guests"])) + 1

    response = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": too_many_guests,
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "EXCEEDS_GUEST_CAPACITY"
