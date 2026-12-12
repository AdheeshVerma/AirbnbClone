from fastapi.testclient import TestClient


def _first_listing_id(client: TestClient) -> int:
    response = client.get("/api/listings?page=1&page_size=1")
    assert response.status_code == 200
    return int(response.json()["items"][0]["id"])


def test_wishlist_add_list_idempotent_and_remove(client: TestClient) -> None:
    listing_id = _first_listing_id(client)

    # Empty initially
    assert client.get("/api/wishlists").json() == []
    assert client.get("/api/wishlists/ids").json() == []

    # Add listing
    added = client.post(f"/api/wishlists/{listing_id}")
    assert added.status_code == 201
    assert added.json()["listing_id"] == listing_id

    # Duplicate add is idempotent
    added_again = client.post(f"/api/wishlists/{listing_id}")
    assert added_again.status_code == 201
    assert added_again.json()["id"] == added.json()["id"]

    # Retrieve list & IDs
    items = client.get("/api/wishlists").json()
    assert len(items) == 1
    assert items[0]["id"] == listing_id
    assert client.get("/api/wishlists/ids").json() == [listing_id]

    # Remove listing
    removed = client.delete(f"/api/wishlists/{listing_id}")
    assert removed.status_code == 204
    assert client.get("/api/wishlists").json() == []
    assert client.get("/api/wishlists/ids").json() == []


def test_wishlist_isolated_per_user(client: TestClient) -> None:
    listing_id = _first_listing_id(client)
    users = client.get("/api/users").json()
    guest = next(u for u in users if u["email"] == "guest@example.com")
    host = next(u for u in users if u["email"] == "clara.host@example.com")

    assert (
        client.post(
            f"/api/wishlists/{listing_id}",
            headers={"X-User-Id": str(guest["id"])},
        ).status_code
        == 201
    )

    assert (
        client.get(
            "/api/wishlists/ids",
            headers={"X-User-Id": str(host["id"])},
        ).json()
        == []
    )


def test_wishlist_missing_listing_returns_404(client: TestClient) -> None:
    response = client.post("/api/wishlists/999999")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "LISTING_NOT_FOUND"
