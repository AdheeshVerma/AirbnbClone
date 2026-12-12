import math

from app.core.errors import NotFoundError, ValidationError
from app.models.listing import Listing
from app.repositories.listing_repository import ListingRepository

MAX_PAGE_SIZE = 50


class ListingService:
    """Use cases for browsing and searching listings."""

    def __init__(self, listing_repository: ListingRepository) -> None:
        self._listings = listing_repository

    def search_listings(
        self,
        *,
        location: str | None = None,
        min_price_cents: int | None = None,
        max_price_cents: int | None = None,
        guests: int | None = None,
        property_type: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> tuple[list[Listing], int, int, int, int]:
        if page < 1:
            raise ValidationError("Page must be at least 1.", code="INVALID_PAGINATION")
        if page_size < 1 or page_size > MAX_PAGE_SIZE:
            raise ValidationError(
                f"Page size must be between 1 and {MAX_PAGE_SIZE}.",
                code="INVALID_PAGINATION",
            )
        if min_price_cents is not None and min_price_cents < 0:
            raise ValidationError("Minimum price cannot be negative.", code="INVALID_PRICE_FILTER")
        if max_price_cents is not None and max_price_cents < 0:
            raise ValidationError("Maximum price cannot be negative.", code="INVALID_PRICE_FILTER")
        if (
            min_price_cents is not None
            and max_price_cents is not None
            and min_price_cents > max_price_cents
        ):
            raise ValidationError(
                "Minimum price cannot exceed maximum price.",
                code="INVALID_PRICE_FILTER",
            )
        if guests is not None and guests < 1:
            raise ValidationError("Guest count must be at least 1.", code="INVALID_GUEST_FILTER")

        items, total = self._listings.list_filtered(
            location=location,
            min_price_cents=min_price_cents,
            max_price_cents=max_price_cents,
            guests=guests,
            property_type=property_type,
            page=page,
            page_size=page_size,
        )
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return items, total, page, page_size, total_pages

    def get_listing_or_fail(self, listing_id: int) -> Listing:
        if listing_id < 1:
            raise ValidationError("Listing ID must be a positive integer.", code="INVALID_ID")
        listing = self._listings.get_by_id(listing_id)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        return listing
