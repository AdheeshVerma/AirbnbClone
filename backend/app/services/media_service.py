import mimetypes
import uuid
from pathlib import Path

from app.adapters.s3_storage import ObjectStorageAdapter
from app.core.errors import ValidationError
from app.models.listing import Listing
from app.models.user import User

ALLOWED_IMAGE_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
S3_REF_PREFIX = "s3://"


class MediaService:
    """Service managing private S3 gallery uploads and short-lived presigned URLs."""

    def __init__(self, storage: ObjectStorageAdapter) -> None:
        self._storage = storage

    def _validate_content_type(self, content_type: str, filename: str) -> str:
        normalized = content_type.strip().lower()
        if normalized in ALLOWED_IMAGE_TYPES:
            return normalized
        guessed, _ = mimetypes.guess_type(filename)
        if guessed and guessed.lower() in ALLOWED_IMAGE_TYPES:
            return guessed.lower()
        raise ValidationError(
            "Unsupported image type. Allowed formats: JPEG, PNG, WebP, GIF.",
            code="UNSUPPORTED_IMAGE_TYPE",
        )

    def _build_object_key(self, *, owner_id: int, filename: str, content_type: str) -> str:
        raw_ext = Path(filename).suffix.lower()
        ext = (
            raw_ext
            if raw_ext in ALLOWED_IMAGE_TYPES.values()
            else ALLOWED_IMAGE_TYPES[content_type]
        )
        return f"{self._storage.key_prefix}/{owner_id}/{uuid.uuid4().hex}{ext}"

    def _extract_safe_key(self, raw_key_or_ref: str) -> str:
        key = raw_key_or_ref.strip()
        if key.startswith(S3_REF_PREFIX):
            key = key[len(S3_REF_PREFIX) :]
        key = key.lstrip("/")
        expected_prefix = f"{self._storage.key_prefix}/"
        if not key.startswith(expected_prefix) or ".." in key.split("/"):
            raise ValidationError(
                "Invalid S3 image key.",
                code="INVALID_IMAGE_KEY",
            )
        return key

    def upload_image(
        self,
        *,
        owner: User,
        filename: str,
        content_type: str,
        data: bytes,
    ) -> tuple[str, str, str, int]:
        if not data:
            raise ValidationError("Image file is empty.", code="EMPTY_IMAGE")
        if len(data) > MAX_IMAGE_BYTES:
            raise ValidationError(
                "Image exceeds the 5 MB upload limit.",
                code="IMAGE_TOO_LARGE",
            )
        resolved_type = self._validate_content_type(content_type, filename)
        object_key = self._build_object_key(
            owner_id=owner.id,
            filename=filename,
            content_type=resolved_type,
        )
        self._storage.upload_bytes(key=object_key, data=data, content_type=resolved_type)
        presigned_url = self._storage.generate_presigned_get_url(key=object_key)
        return (
            object_key,
            f"{S3_REF_PREFIX}{object_key}",
            presigned_url,
            self._storage.expiry_seconds,
        )

    def create_presigned_upload(
        self,
        *,
        owner: User,
        filename: str,
        content_type: str,
    ) -> tuple[str, str, str, str, int]:
        resolved_type = self._validate_content_type(content_type, filename)
        object_key = self._build_object_key(
            owner_id=owner.id,
            filename=filename,
            content_type=resolved_type,
        )
        upload_url = self._storage.generate_presigned_put_url(
            key=object_key,
            content_type=resolved_type,
        )
        view_url = self._storage.generate_presigned_get_url(key=object_key)
        return (
            object_key,
            f"{S3_REF_PREFIX}{object_key}",
            upload_url,
            view_url,
            self._storage.expiry_seconds,
        )

    def create_presigned_get(self, raw_key_or_ref: str) -> tuple[str, str, int]:
        object_key = self._extract_safe_key(raw_key_or_ref)
        url = self._storage.generate_presigned_get_url(key=object_key)
        return object_key, url, self._storage.expiry_seconds

    def resolve_image_url(self, value: str) -> str:
        """Convert stored s3:// references into short-lived presigned GET URLs."""
        if not value.startswith(S3_REF_PREFIX):
            return value
        if not self._storage.is_configured:
            return value
        object_key = self._extract_safe_key(value)
        return self._storage.generate_presigned_get_url(key=object_key)

    def hydrate_listing_images(self, listing: Listing) -> Listing:
        """Return the listing with any s3:// image_url / image_urls signed for viewing."""
        listing.image_url = self.resolve_image_url(listing.image_url)
        if listing.image_urls:
            listing.image_urls = [self.resolve_image_url(url) for url in listing.image_urls]
        return listing
