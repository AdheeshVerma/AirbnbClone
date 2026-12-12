import logging
from typing import Protocol

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from app.core.config import Settings
from app.core.errors import AppError, ServiceUnavailableError

logger = logging.getLogger(__name__)


class ObjectStorageAdapter(Protocol):
    """Protocol isolating external object storage operations for easy testing."""

    @property
    def is_configured(self) -> bool: ...

    @property
    def expiry_seconds(self) -> int: ...

    @property
    def key_prefix(self) -> str: ...

    def upload_bytes(self, *, key: str, data: bytes, content_type: str) -> None: ...

    def generate_presigned_get_url(self, *, key: str, expires_in: int | None = None) -> str: ...

    def generate_presigned_put_url(
        self,
        *,
        key: str,
        content_type: str,
        expires_in: int | None = None,
    ) -> str: ...


class S3StorageAdapter:
    """AWS S3 adapter configured strictly with explicit IAM access/secret keys and SigV4."""

    def __init__(self, settings: Settings) -> None:
        self._access_key_id = settings.aws_access_key_id.strip()
        self._secret_access_key = settings.aws_secret_access_key.strip()
        self._region = settings.aws_region.strip() or "ap-south-1"
        self._bucket = settings.s3_bucket_name.strip()
        self._expiry_seconds = max(60, min(settings.s3_presigned_url_expiry_seconds, 3600))
        self._key_prefix = settings.s3_key_prefix.strip().strip("/") or "listings"
        self._client = None

        if self.is_configured:
            self._client = boto3.client(
                "s3",
                aws_access_key_id=self._access_key_id,
                aws_secret_access_key=self._secret_access_key,
                region_name=self._region,
                endpoint_url=f"https://s3.{self._region}.amazonaws.com",
                config=Config(
                    signature_version="s3v4",
                    s3={"addressing_style": "virtual"},
                ),
            )

    @property
    def is_configured(self) -> bool:
        return bool(self._access_key_id and self._secret_access_key and self._bucket)

    @property
    def expiry_seconds(self) -> int:
        return self._expiry_seconds

    @property
    def key_prefix(self) -> str:
        return self._key_prefix

    def _require_client(self):
        if not self.is_configured or self._client is None:
            raise ServiceUnavailableError(
                "S3 storage is not configured. Set AWS_ACCESS_KEY_ID, "
                "AWS_SECRET_ACCESS_KEY, AWS_REGION, and S3_BUCKET_NAME in backend/.env.",
                code="S3_NOT_CONFIGURED",
            )
        return self._client

    def upload_bytes(self, *, key: str, data: bytes, content_type: str) -> None:
        client = self._require_client()
        try:
            client.put_object(
                Bucket=self._bucket,
                Key=key,
                Body=data,
                ContentType=content_type,
                ServerSideEncryption="AES256",
            )
        except (BotoCoreError, ClientError) as exc:
            logger.warning("S3 upload failed for key=%s: %s", key, exc)
            raise AppError(
                "Failed to upload image to S3.",
                code="S3_UPLOAD_FAILED",
            ) from exc

    def generate_presigned_get_url(self, *, key: str, expires_in: int | None = None) -> str:
        client = self._require_client()
        ttl = self._expiry_seconds if expires_in is None else max(60, min(expires_in, 3600))
        try:
            url: str = client.generate_presigned_url(
                ClientMethod="get_object",
                Params={
                    "Bucket": self._bucket,
                    "Key": key,
                    "ResponseContentDisposition": "inline",
                },
                ExpiresIn=ttl,
            )
            return url
        except (BotoCoreError, ClientError) as exc:
            raise AppError(
                "Failed to generate short-lived S3 image URL.",
                code="S3_PRESIGN_FAILED",
            ) from exc

    def generate_presigned_put_url(
        self,
        *,
        key: str,
        content_type: str,
        expires_in: int | None = None,
    ) -> str:
        client = self._require_client()
        ttl = self._expiry_seconds if expires_in is None else max(60, min(expires_in, 3600))
        try:
            url: str = client.generate_presigned_url(
                ClientMethod="put_object",
                Params={
                    "Bucket": self._bucket,
                    "Key": key,
                    "ContentType": content_type,
                    "ServerSideEncryption": "AES256",
                },
                ExpiresIn=ttl,
            )
            return url
        except (BotoCoreError, ClientError) as exc:
            raise AppError(
                "Failed to generate S3 upload URL.",
                code="S3_PRESIGN_FAILED",
            ) from exc
