from datetime import date, timedelta

from fastapi.testclient import TestClient


def _user_id_by_email(client: TestClient, email: str) -> int:
    users = client.get("/api/users").json()
    return int(next(u["id"] for u in users if u["email"] == email))


def test_booking_and_cancel_create_notifications(client: TestClient) -> None:
    guest_id = _user_id_by_email(client, "guest@example.com")
    host_id = _user_id_by_email(client, "clara.host@example.com")

    host_listing_id = client.get(
        "/api/host/listings",
        headers={"X-User-Id": str(host_id)},
    ).json()[0]["id"]

    start = date.today() + timedelta(days=90)
    end = start + timedelta(days=2)

    booked = client.post(
        "/api/bookings",
        headers={"X-User-Id": str(guest_id)},
        json={
            "listing_id": host_listing_id,
            "check_in": start.isoformat(),
            "check_out": end.isoformat(),
            "guests": 1,
        },
    )
    assert booked.status_code == 201
    booking_id = booked.json()["id"]

    # Both guest and host receive unread notifications
    guest_notifs = client.get(
        "/api/notifications",
        headers={"X-User-Id": str(guest_id)},
    ).json()
    assert any(n["kind"] == "booking_confirmed" for n in guest_notifs)
    assert (
        client.get(
            "/api/notifications/unread-count",
            headers={"X-User-Id": str(guest_id)},
        ).json()["unread_count"]
        >= 1
    )

    host_notifs = client.get(
        "/api/notifications",
        headers={"X-User-Id": str(host_id)},
    ).json()
    assert any(n["kind"] == "new_booking" for n in host_notifs)

    # Mark single notification read (and enforce ownership)
    guest_notif_id = guest_notifs[0]["id"]
    forbidden = client.post(
        f"/api/notifications/{guest_notif_id}/read",
        headers={"X-User-Id": str(host_id)},
    )
    assert forbidden.status_code == 403

    marked = client.post(
        f"/api/notifications/{guest_notif_id}/read",
        headers={"X-User-Id": str(guest_id)},
    )
    assert marked.status_code == 200
    assert marked.json()["is_read"] is True

    # Cancel booking generates another notification, then mark all read
    cancelled = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers={"X-User-Id": str(guest_id)},
    )
    assert cancelled.status_code == 200

    cleared = client.post(
        "/api/notifications/read-all",
        headers={"X-User-Id": str(guest_id)},
    )
    assert cleared.status_code == 200
    assert cleared.json()["unread_count"] == 0
