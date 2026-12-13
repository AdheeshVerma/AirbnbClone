import mimetypes
import uuid
from pathlib import Path

from app.adapters.s3_storage import ObjectStorageAdapter
from app.core.errors import ForbiddenError, ValidationError
from app.models.user import User
from app.repositories.listing_repository import ListingRepository

ALLOWED_IMAGE_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024
S3_REF_PREFIX = "s3://"


class MediaService:
    def __init__(
        self,
        storage: ObjectStorageAdapter,
        listing_repository: ListingRepository | None = None,
    ) -> None:
        self._storage = storage
        self._listings = listing_repository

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
        if not key.startswith(f"{self._storage.key_prefix}/") or ".." in key.split("/"):
            raise ValidationError("Invalid S3 image key.", code="INVALID_IMAGE_KEY")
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
            raise ValidationError("Image exceeds the 5 MB upload limit.", code="IMAGE_TOO_LARGE")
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
        return (
            object_key,
            f"{S3_REF_PREFIX}{object_key}",
            self._storage.generate_presigned_put_url(key=object_key, content_type=resolved_type),
            self._storage.generate_presigned_get_url(key=object_key),
            self._storage.expiry_seconds,
        )

    def create_presigned_get(self, raw_key_or_ref: str, actor: User) -> tuple[str, str, int]:
        object_key = self._extract_safe_key(raw_key_or_ref)
        owner_prefix = f"{self._storage.key_prefix}/{actor.id}/"
        is_owner = object_key.startswith(owner_prefix)
        is_public_listing_image = (
            self._listings is not None
            and self._listings.has_active_listing_with_image(f"{S3_REF_PREFIX}{object_key}")
        )
        if not is_owner and not is_public_listing_image:
            raise ForbiddenError(
                "You do not have permission to access this image.",
                code="FORBIDDEN_MEDIA_ACCESS",
            )
        return (
            object_key,
            self._storage.generate_presigned_get_url(key=object_key),
            self._storage.expiry_seconds,
        )

    def resolve_image_url(self, value: str) -> str:
        if not value.startswith(S3_REF_PREFIX) or not self._storage.is_configured:
            return value
        return self._storage.generate_presigned_get_url(key=self._extract_safe_key(value))
