from fastapi.testclient import TestClient


def test_login_as_guest_succeeds(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={
            "email": "guest@example.com",
            "password": "Guest@123",
            "expected_role": "guest",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == "guest@example.com"
    assert data["user"]["role"] == "guest"


def test_login_as_host_succeeds(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={
            "email": "clara.host@example.com",
            "password": "Host@123",
            "expected_role": "host",
        },
    )
    assert response.status_code == 200
    assert response.json()["user"]["role"] == "host"


def test_login_wrong_password_returns_401(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"email": "guest@example.com", "password": "wrong-password"},
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_login_role_mismatch_returns_403(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={
            "email": "guest@example.com",
            "password": "Guest@123",
            "expected_role": "host",
        },
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "ROLE_MISMATCH"


def test_logout_returns_confirmation(client: TestClient) -> None:
    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert "Logged out" in response.json()["message"]
