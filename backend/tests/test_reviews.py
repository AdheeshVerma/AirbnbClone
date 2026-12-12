from fastapi.testclient import TestClient


def _first_listing_id(client: TestClient) -> int:
    response = client.get("/api/listings?page=1&page_size=1")
    assert response.status_code == 200
    return int(response.json()["items"][0]["id"])


def _user_id_by_email(client: TestClient, email: str) -> int:
    users = client.get("/api/users").json()
    return int(next(u["id"] for u in users if u["email"] == email))


def test_review_crud_and_listing_stats_recalculation(client: TestClient) -> None:
    listing_id = _first_listing_id(client)
    guest_id = _user_id_by_email(client, "guest@example.com")
    host_id = _user_id_by_email(client, "clara.host@example.com")

    # Initially empty
    assert client.get(f"/api/listings/{listing_id}/reviews").json() == []

    # Create review as guest
    created = client.post(
        f"/api/listings/{listing_id}/reviews",
        headers={"X-User-Id": str(guest_id)},
        json={"rating": 4, "comment": "Very cozy stay and super clean!"},
    )
    assert created.status_code == 201
    review_id = created.json()["id"]
    assert created.json()["rating"] == 4

    # Duplicate review from same user returns 409
    dup = client.post(
        f"/api/listings/{listing_id}/reviews",
        headers={"X-User-Id": str(guest_id)},
        json={"rating": 5, "comment": "Trying to post a duplicate review."},
    )
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "REVIEW_ALREADY_EXISTS"

    # Second user adds a review -> avg = (4 + 2) / 2 = 3.0, count = 2
    second = client.post(
        f"/api/listings/{listing_id}/reviews",
        headers={"X-User-Id": str(host_id)},
        json={"rating": 2, "comment": "Nice view but parking was tricky."},
    )
    assert second.status_code == 201

    detail = client.get(f"/api/listings/{listing_id}").json()
    assert detail["rating"] == 3.0
    assert detail["review_count"] == 2

    # Guest updates own review -> avg = (5 + 2) / 2 = 3.5
    updated = client.put(
        f"/api/reviews/{review_id}",
        headers={"X-User-Id": str(guest_id)},
        json={"rating": 5, "comment": "Actually loved everything after all!"},
    )
    assert updated.status_code == 200
    assert updated.json()["rating"] == 5

    detail_after_update = client.get(f"/api/listings/{listing_id}").json()
    assert detail_after_update["rating"] == 3.5
    assert detail_after_update["review_count"] == 2

    # Guest deletes own review -> avg = 2.0, count = 1
    deleted = client.delete(
        f"/api/reviews/{review_id}",
        headers={"X-User-Id": str(guest_id)},
    )
    assert deleted.status_code == 204

    detail_after_delete = client.get(f"/api/listings/{listing_id}").json()
    assert detail_after_delete["rating"] == 2.0
    assert detail_after_delete["review_count"] == 1


def test_review_ownership_enforced(client: TestClient) -> None:
    listing_id = _first_listing_id(client)
    guest_id = _user_id_by_email(client, "guest@example.com")
    host_id = _user_id_by_email(client, "clara.host@example.com")

    created = client.post(
        f"/api/listings/{listing_id}/reviews",
        headers={"X-User-Id": str(guest_id)},
        json={"rating": 5, "comment": "Outstanding hospitality!"},
    )
    review_id = created.json()["id"]

    edit_forbidden = client.put(
        f"/api/reviews/{review_id}",
        headers={"X-User-Id": str(host_id)},
        json={"rating": 1},
    )
    assert edit_forbidden.status_code == 403
    assert edit_forbidden.json()["error"]["code"] == "FORBIDDEN_REVIEW_ACTION"

    del_forbidden = client.delete(
        f"/api/reviews/{review_id}",
        headers={"X-User-Id": str(host_id)},
    )
    assert del_forbidden.status_code == 403
    assert del_forbidden.json()["error"]["code"] == "FORBIDDEN_REVIEW_ACTION"
