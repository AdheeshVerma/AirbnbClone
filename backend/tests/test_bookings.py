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


def test_list_my_bookings_and_cancel_frees_dates(client: TestClient) -> None:
    listing = _first_listing(client)
    start = date.today() + timedelta(days=50)
    end = start + timedelta(days=3)

    created = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert created.status_code == 201
    booking_id = created.json()["id"]

    trips = client.get("/api/bookings/me")
    assert trips.status_code == 200
    assert any(b["id"] == booking_id for b in trips.json())

    # Cancel booking
    cancelled = client.post(f"/api/bookings/{booking_id}/cancel")
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"

    # Re-cancelling returns 409
    second_cancel = client.post(f"/api/bookings/{booking_id}/cancel")
    assert second_cancel.status_code == 409
    assert second_cancel.json()["error"]["code"] == "BOOKING_ALREADY_CANCELLED"

    # Dates are now available again since only confirmed bookings block availability
    rebook = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert rebook.status_code == 201


def test_cannot_cancel_another_users_booking(client: TestClient) -> None:
    listing = _first_listing(client)
    start = date.today() + timedelta(days=60)
    end = start + timedelta(days=2)

    created = client.post(
        "/api/bookings",
        json={
            "listing_id": listing["id"],
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert created.status_code == 201
    booking_id = created.json()["id"]

    users = client.get("/api/users").json()
    other_user = next(u for u in users if u["email"] != "guest@example.com")

    forbidden = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers={"X-User-Id": str(other_user["id"])},
    )
    assert forbidden.status_code == 403
    assert forbidden.json()["error"]["code"] == "FORBIDDEN_BOOKING_ACTION"


def test_listing_availability_returns_only_confirmed_ranges(client: TestClient) -> None:
    listing = _first_listing(client)
    listing_id = listing["id"]
    start = date.today() + timedelta(days=80)
    end = start + timedelta(days=4)

    created = client.post(
        "/api/bookings",
        json={
            "listing_id": listing_id,
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert created.status_code == 201
    booking_id = created.json()["id"]

    avail = client.get(f"/api/listings/{listing_id}/availability")
    assert avail.status_code == 200
    assert avail.json() == [
        {"check_in": start.isoformat(), "check_out": end.isoformat()},
    ]

    # Cancel booking -> dates must disappear from availability
    cancel_res = client.post(f"/api/bookings/{booking_id}/cancel")
    assert cancel_res.status_code == 200

    avail_after = client.get(f"/api/listings/{listing_id}/availability")
    assert avail_after.status_code == 200
    assert avail_after.json() == []


def test_listing_availability_missing_listing_returns_404(client: TestClient) -> None:
    response = client.get("/api/listings/999999/availability")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "LISTING_NOT_FOUND"
