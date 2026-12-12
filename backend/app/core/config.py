from functools import lru_cache
from zoneinfo import ZoneInfo

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Immutable application configuration loaded from environment variables."""

    app_name: str = "Airbnb Clone API"
    environment: str = "development"
    database_url: str = "sqlite:///./airbnb.db"
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    default_user_email: str = "guest@example.com"
    default_timezone: str = "UTC"
    service_fee_rate_bps: int = 1200  # 12% service fee in basis points

    # AWS S3 settings (required for private gallery uploads and short-lived presigned URLs)
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_region: str = "ap-south-1"
    s3_bucket_name: str = ""
    s3_presigned_url_expiry_seconds: int = 300
    s3_key_prefix: str = "listings"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def timezone(self) -> ZoneInfo:
        return ZoneInfo(self.default_timezone)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the cached application settings instance."""
    return Settings()
