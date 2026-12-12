from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import get_listing_service
from app.schemas.common import PaginatedResponse
from app.schemas.listing import ListingSummary
from app.services.listing_service import ListingService

router = APIRouter(prefix="/api/listings", tags=["listings"])


@router.get("", response_model=PaginatedResponse[ListingSummary])
def list_listings(
    listing_service: Annotated[ListingService, Depends(get_listing_service)],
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
        items=[ListingSummary.model_validate(item) for item in items],
        total=total,
        page=current_page,
        page_size=size,
        total_pages=total_pages,
    )
