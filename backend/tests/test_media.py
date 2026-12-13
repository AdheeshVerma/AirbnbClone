from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.adapters.s3_storage import S3StorageAdapter
from app.api.deps import get_object_storage
from app.core.config import Settings
from app.db.session import get_db
from app.main import create_app


class FakeStorageAdapter:
    def __init__(self) -> None:
        self.uploaded: dict[str, tuple[bytes, str]] = {}

    @property
    def is_configured(self) -> bool:
        return True

    @property
    def expiry_seconds(self) -> int:
        return 300

    @property
    def key_prefix(self) -> str:
        return "listings"

    def upload_bytes(self, *, key: str, data: bytes, content_type: str) -> None:
        self.uploaded[key] = (data, content_type)

    def generate_presigned_get_url(self, *, key: str, expires_in: int | None = None) -> str:
        ttl = expires_in or self.expiry_seconds
        return f"https://example-bucket.s3.amazonaws.com/{key}?X-Amz-Expires={ttl}&signed=1"

    def generate_presigned_put_url(
        self,
        *,
        key: str,
        content_type: str,
        expires_in: int | None = None,
    ) -> str:
        ttl = expires_in or self.expiry_seconds
        return (
            f"https://example-bucket.s3.amazonaws.com/{key}"
            f"?upload=1&type={content_type}&X-Amz-Expires={ttl}"
        )


def _user_id_by_email(client: TestClient, email: str) -> int:
    return int(next(u["id"] for u in client.get("/api/users").json() if u["email"] == email))


@pytest.fixture()
def fake_storage() -> FakeStorageAdapter:
    return FakeStorageAdapter()


@pytest.fixture()
def s3_client(seeded_db: Session, fake_storage: FakeStorageAdapter) -> Generator[TestClient]:
    app = create_app()

    def _override_db() -> Generator[Session]:
        yield seeded_db

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_object_storage] = lambda: fake_storage
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()


def test_upload_image_and_sign_listing_gallery(
    s3_client: TestClient,
    fake_storage: FakeStorageAdapter,
) -> None:
    host_id = _user_id_by_email(s3_client, "clara.host@example.com")
    guest_id = _user_id_by_email(s3_client, "guest@example.com")

    upload_res = s3_client.post(
        "/api/media/upload",
        headers={"X-User-Id": str(host_id)},
        files={"file": ("living-room.png", b"\x89PNG\r\n\x1a\nfakebytes", "image/png")},
    )
    assert upload_res.status_code == 201
    uploaded = upload_res.json()
    assert uploaded["object_key"].startswith(f"listings/{host_id}/")
    assert uploaded["storage_ref"].startswith("s3://listings/")
    assert "X-Amz-Expires=300" in uploaded["url"]
    assert uploaded["object_key"] in fake_storage.uploaded

    forbidden = s3_client.get(
        f"/api/media/presign-get?key={uploaded['object_key']}",
        headers={"X-User-Id": str(guest_id)},
    )
    assert forbidden.status_code == 403
    assert forbidden.json()["error"]["code"] == "FORBIDDEN_MEDIA_ACCESS"

    created = s3_client.post(
        "/api/listings",
        headers={"X-User-Id": str(host_id)},
        json={
            "title": "S3 Gallery Villa",
            "description": "Private S3 gallery test listing with signed URLs.",
            "location": "Goa, India",
            "city": "Goa",
            "country": "India",
            "property_type": "Villa",
            "price_per_night_cents": 22000,
            "cleaning_fee_cents": 3000,
            "max_guests": 4,
            "bedrooms": 2,
            "beds": 2,
            "bathrooms": 2.0,
            "image_url": uploaded["storage_ref"],
            "image_urls": [uploaded["storage_ref"]],
            "amenities": ["Wifi", "Pool"],
        },
    )
    assert created.status_code == 201
    detail = created.json()
    assert detail["image_url"].startswith("https://example-bucket.s3.amazonaws.com/listings/")
    assert "X-Amz-Expires=300" in detail["image_urls"][0]

    allowed = s3_client.get(
        f"/api/media/presign-get?key={uploaded['object_key']}",
        headers={"X-User-Id": str(guest_id)},
    )
    assert allowed.status_code == 200


def test_presign_upload_and_get_reject_invalid_key(s3_client: TestClient) -> None:
    res = s3_client.post(
        "/api/media/presign-upload",
        json={"filename": "kitchen.jpg", "content_type": "image/jpeg"},
    )
    assert res.status_code == 200
    assert res.json()["expires_in"] == 300
    assert "upload=1" in res.json()["upload_url"]

    bad_key = s3_client.get("/api/media/presign-get?key=../../etc/passwd")
    assert bad_key.status_code == 422
    assert bad_key.json()["error"]["code"] == "INVALID_IMAGE_KEY"


def test_upload_rejects_unsupported_mime_type(s3_client: TestClient) -> None:
    res = s3_client.post(
        "/api/media/upload",
        files={"file": ("script.exe", b"not-an-image", "application/octet-stream")},
    )
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "UNSUPPORTED_IMAGE_TYPE"


def test_unconfigured_s3_returns_503(seeded_db: Session) -> None:
    app = create_app()

    def _override_db() -> Generator[Session]:
        yield seeded_db

    unconfigured = S3StorageAdapter(
        Settings(
            _env_file=None,  # type: ignore[call-arg]
            aws_access_key_id="",
            aws_secret_access_key="",
            s3_bucket_name="",
        )
    )
    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_object_storage] = lambda: unconfigured
    with TestClient(app) as tc:
        res = tc.post(
            "/api/media/presign-upload",
            json={"filename": "room.jpg", "content_type": "image/jpeg"},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "S3_NOT_CONFIGURED"
    app.dependency_overrides.clear()
