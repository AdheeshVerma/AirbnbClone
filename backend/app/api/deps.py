from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.adapters.s3_storage import ObjectStorageAdapter, S3StorageAdapter
from app.core.config import Settings, get_settings
from app.core.errors import ValidationError
from app.db.session import get_db
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.listing_repository import ListingRepository
from app.repositories.notification_repository import NotificationRepository
from app.repositories.review_repository import ReviewRepository
from app.repositories.user_repository import UserRepository
from app.repositories.wishlist_repository import WishlistRepository
from app.services.auth_service import AuthService
from app.services.booking_service import BookingService
from app.services.listing_service import ListingService
from app.services.media_service import MediaService
from app.services.notification_service import NotificationService
from app.services.review_service import ReviewService
from app.services.user_service import UserService
from app.services.wishlist_service import WishlistService

DbSession = Annotated[Session, Depends(get_db)]
AppSettings = Annotated[Settings, Depends(get_settings)]


def get_user_repository(db: DbSession) -> UserRepository:
    return UserRepository(db)


def get_user_service(
    user_repo: Annotated[UserRepository, Depends(get_user_repository)],
) -> UserService:
    return UserService(user_repo)


def get_auth_service(
    user_repo: Annotated[UserRepository, Depends(get_user_repository)],
) -> AuthService:
    return AuthService(user_repo)


def get_listing_repository(db: DbSession) -> ListingRepository:
    return ListingRepository(db)


def get_listing_service(
    listing_repo: Annotated[ListingRepository, Depends(get_listing_repository)],
) -> ListingService:
    return ListingService(listing_repo)


def get_booking_repository(db: DbSession) -> BookingRepository:
    return BookingRepository(db)


def get_notification_repository(db: DbSession) -> NotificationRepository:
    return NotificationRepository(db)


def get_notification_service(
    notification_repo: Annotated[NotificationRepository, Depends(get_notification_repository)],
) -> NotificationService:
    return NotificationService(notification_repo)


def get_booking_service(
    booking_repo: Annotated[BookingRepository, Depends(get_booking_repository)],
    listing_repo: Annotated[ListingRepository, Depends(get_listing_repository)],
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
    settings: AppSettings,
) -> BookingService:
    return BookingService(
        booking_repo,
        listing_repo,
        timezone=settings.timezone,
        service_fee_rate_bps=settings.service_fee_rate_bps,
        notification_service=notification_service,
    )


def get_wishlist_repository(db: DbSession) -> WishlistRepository:
    return WishlistRepository(db)


def get_wishlist_service(
    wishlist_repo: Annotated[WishlistRepository, Depends(get_wishlist_repository)],
    listing_repo: Annotated[ListingRepository, Depends(get_listing_repository)],
) -> WishlistService:
    return WishlistService(wishlist_repo, listing_repo)


def get_review_repository(db: DbSession) -> ReviewRepository:
    return ReviewRepository(db)


def get_object_storage(settings: AppSettings) -> ObjectStorageAdapter:
    return S3StorageAdapter(settings)


def get_media_service(
    storage: Annotated[ObjectStorageAdapter, Depends(get_object_storage)],
) -> MediaService:
    return MediaService(storage)


def get_review_service(
    review_repo: Annotated[ReviewRepository, Depends(get_review_repository)],
    listing_repo: Annotated[ListingRepository, Depends(get_listing_repository)],
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
) -> ReviewService:
    return ReviewService(
        review_repo,
        listing_repo,
        notification_service=notification_service,
    )


def get_current_user(
    user_service: Annotated[UserService, Depends(get_user_service)],
    settings: AppSettings,
    x_user_id: Annotated[str | None, Header(alias="X-User-Id")] = None,
) -> User:
    """Resolve the mock authenticated user via optional X-User-Id header."""
    parsed_id: int | None = None
    if x_user_id is not None and x_user_id.strip() != "":
        try:
            parsed_id = int(x_user_id)
        except ValueError as exc:
            raise ValidationError(
                "X-User-Id header must be a positive integer.",
                code="INVALID_USER_HEADER",
            ) from exc
        if parsed_id <= 0:
            raise ValidationError(
                "X-User-Id header must be a positive integer.",
                code="INVALID_USER_HEADER",
            )
    return user_service.resolve_current_user(
        user_id=parsed_id,
        default_email=settings.default_user_email,
    )


CurrentUser = Annotated[User, Depends(get_current_user)]
