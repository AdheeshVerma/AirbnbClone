from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import CurrentUser, get_booking_service, get_listing_service, get_media_service
from app.schemas.booking import BookingDetailResponse
from app.schemas.listing import ListingSummary
from app.services.booking_service import BookingService
from app.services.listing_service import ListingService
from app.services.media_service import MediaService

router = APIRouter(prefix="/api/host", tags=["host"])


@router.get("/listings", response_model=list[ListingSummary])
def list_host_listings(
    current_user: CurrentUser,
    listing_service: Annotated[ListingService, Depends(get_listing_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> list[ListingSummary]:
    listings = listing_service.list_host_listings(host=current_user)
    signed: list[ListingSummary] = []
    for item in listings:
        summary = ListingSummary.model_validate(item)
        signed.append(
            summary.model_copy(
                update={"image_url": media_service.resolve_image_url(summary.image_url)}
            )
        )
    return signed


@router.get("/bookings", response_model=list[BookingDetailResponse])
def list_host_bookings(
    current_user: CurrentUser,
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> list[BookingDetailResponse]:
    bookings = booking_service.list_host_bookings(host=current_user)
    signed: list[BookingDetailResponse] = []
    for item in bookings:
        detail = BookingDetailResponse.model_validate(item)
        signed_listing = detail.listing.model_copy(
            update={"image_url": media_service.resolve_image_url(detail.listing.image_url)}
        )
        signed.append(detail.model_copy(update={"listing": signed_listing}))
    return signed
