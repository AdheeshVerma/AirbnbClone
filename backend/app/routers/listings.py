from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Response, status

from app.api.deps import CurrentUser, get_booking_service, get_listing_service, get_media_service
from app.schemas.common import PaginatedResponse
from app.schemas.listing import (
    BookedDateRange,
    ListingCreate,
    ListingDetail,
    ListingSummary,
    ListingUpdate,
)
from app.services.booking_service import BookingService
from app.services.listing_service import ListingService
from app.services.media_service import MediaService

router = APIRouter(prefix="/api/listings", tags=["listings"])


def _sign_summary(item: object, media_service: MediaService) -> ListingSummary:
    summary = ListingSummary.model_validate(item)
    return summary.model_copy(
        update={"image_url": media_service.resolve_image_url(summary.image_url)}
    )


def _sign_detail(item: object, media_service: MediaService) -> ListingDetail:
    detail = ListingDetail.model_validate(item)
    return detail.model_copy(
        update={
            "image_url": media_service.resolve_image_url(detail.image_url),
            "image_urls": [media_service.resolve_image_url(url) for url in detail.image_urls],
        }
    )


@router.get("", response_model=PaginatedResponse[ListingSummary])
def list_listings(
    listing_service: Annotated[ListingService, Depends(get_listing_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
    location: Annotated[str | None, Query(max_length=120)] = None,
    min_price_cents: Annotated[int | None, Query(ge=0)] = None,
    max_price_cents: Annotated[int | None, Query(ge=0)] = None,
    guests: Annotated[int | None, Query(ge=1, le=32)] = None,
    property_type: Annotated[str | None, Query(max_length=60)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 12,
) -> PaginatedResponse[ListingSummary]:
    items, total, current_page, size, total_pages = listing_service.search_listings(
        location=location,
        min_price_cents=min_price_cents,
        max_price_cents=max_price_cents,
        guests=guests,
        property_type=property_type,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse[ListingSummary](
        items=[_sign_summary(item, media_service) for item in items],
        total=total,
        page=current_page,
        page_size=size,
        total_pages=total_pages,
    )


@router.get("/{listing_id}", response_model=ListingDetail)
def get_listing(
    listing_id: Annotated[int, Path(ge=1)],
    listing_service: Annotated[ListingService, Depends(get_listing_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> ListingDetail:
    listing = listing_service.get_listing_or_fail(listing_id)
    return _sign_detail(listing, media_service)


@router.get("/{listing_id}/availability", response_model=list[BookedDateRange])
def get_listing_availability(
    listing_id: Annotated[int, Path(ge=1)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> list[BookedDateRange]:
    ranges = booking_service.get_booked_date_ranges(listing_id)
    return [BookedDateRange(check_in=start, check_out=end) for start, end in ranges]


@router.post("", response_model=ListingDetail, status_code=status.HTTP_201_CREATED)
def create_listing(
    payload: ListingCreate,
    current_user: CurrentUser,
    listing_service: Annotated[ListingService, Depends(get_listing_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> ListingDetail:
    listing = listing_service.create_listing(payload, host=current_user)
    return _sign_detail(listing, media_service)


@router.put("/{listing_id}", response_model=ListingDetail)
def update_listing(
    listing_id: Annotated[int, Path(ge=1)],
    payload: ListingUpdate,
    current_user: CurrentUser,
    listing_service: Annotated[ListingService, Depends(get_listing_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> ListingDetail:
    listing = listing_service.update_listing(listing_id, payload, actor=current_user)
    return _sign_detail(listing, media_service)


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_listing(
    listing_id: Annotated[int, Path(ge=1)],
    current_user: CurrentUser,
    listing_service: Annotated[ListingService, Depends(get_listing_service)],
) -> Response:
    listing_service.deactivate_listing(listing_id, actor=current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
