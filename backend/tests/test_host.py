from datetime import date, timedelta

from fastapi.testclient import TestClient


def _user_id_by_email(client: TestClient, email: str) -> int:
    users = client.get("/api/users").json()
    match = next(u for u in users if u["email"] == email)
    return int(match["id"])


def test_host_create_update_and_deactivate_listing(client: TestClient) -> None:
    clara_id = _user_id_by_email(client, "clara.host@example.com")
    headers = {"X-User-Id": str(clara_id)}

    created = client.post(
        "/api/listings",
        headers=headers,
        json={
            "title": "Harbor View Studio",
            "description": "Cozy harborfront studio with morning light and balcony.",
            "location": "Portland, Maine",
            "city": "Portland",
            "country": "United States",
            "property_type": "Apartment",
            "price_per_night_cents": 17500,
            "cleaning_fee_cents": 4000,
            "max_guests": 2,
            "bedrooms": 1,
            "beds": 1,
            "bathrooms": 1.0,
            "image_url": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
            "amenities": ["Wifi", "Kitchen"],
        },
    )
    assert created.status_code == 201
    listing_id = created.json()["id"]
    assert created.json()["host_id"] == clara_id

    updated = client.put(
        f"/api/listings/{listing_id}",
        headers=headers,
        json={"title": "Harbor View Penthouse", "price_per_night_cents": 21000},
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Harbor View Penthouse"
    assert updated.json()["price_per_night_cents"] == 21000

    deleted = client.delete(f"/api/listings/{listing_id}", headers=headers)
    assert deleted.status_code == 204

    detail = client.get(f"/api/listings/{listing_id}")
    assert detail.status_code == 404


def test_non_owner_cannot_update_or_delete_listing(client: TestClient) -> None:
    clara_id = _user_id_by_email(client, "clara.host@example.com")
    daniel_id = _user_id_by_email(client, "daniel.host@example.com")

    clara_listings = client.get(
        "/api/host/listings",
        headers={"X-User-Id": str(clara_id)},
    ).json()
    assert len(clara_listings) > 0
    listing_id = clara_listings[0]["id"]

    update_res = client.put(
        f"/api/listings/{listing_id}",
        headers={"X-User-Id": str(daniel_id)},
        json={"title": "Hijacked Listing"},
    )
    assert update_res.status_code == 403
    assert update_res.json()["error"]["code"] == "FORBIDDEN_LISTING_ACTION"

    delete_res = client.delete(
        f"/api/listings/{listing_id}",
        headers={"X-User-Id": str(daniel_id)},
    )
    assert delete_res.status_code == 403
    assert delete_res.json()["error"]["code"] == "FORBIDDEN_LISTING_ACTION"


def test_host_sees_bookings_on_own_listings(client: TestClient) -> None:
    clara_id = _user_id_by_email(client, "clara.host@example.com")
    guest_id = _user_id_by_email(client, "guest@example.com")

    clara_listing_id = client.get(
        "/api/host/listings",
        headers={"X-User-Id": str(clara_id)},
    ).json()[0]["id"]

    start = date.today() + timedelta(days=70)
    end = start + timedelta(days=2)
    booked = client.post(
        "/api/bookings",
        headers={"X-User-Id": str(guest_id)},
        json={
            "listing_id": clara_listing_id,
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert booked.status_code == 201

    host_bookings = client.get(
        "/api/host/bookings",
        headers={"X-User-Id": str(clara_id)},
    )
    assert host_bookings.status_code == 200
    assert any(b["id"] == booked.json()["id"] for b in host_bookings.json())


def test_guest_cannot_create_listing_returns_403(client: TestClient) -> None:
    guest_id = _user_id_by_email(client, "guest@example.com")
    res = client.post(
        "/api/listings",
        headers={"X-User-Id": str(guest_id)},
        json={
            "title": "Unauthorized Guest Loft",
            "description": "A guest should not be able to publish a listing.",
            "location": "Austin, Texas",
            "city": "Austin",
            "country": "United States",
            "property_type": "Loft",
            "price_per_night_cents": 15000,
            "cleaning_fee_cents": 3000,
            "max_guests": 2,
            "bedrooms": 1,
            "beds": 1,
            "bathrooms": 1.0,
            "image_url": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
            "amenities": ["Wifi"],
        },
    )
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "HOST_ROLE_REQUIRED"
