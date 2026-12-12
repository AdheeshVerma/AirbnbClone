import math

from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.models.listing import Listing
from app.models.user import User
from app.repositories.listing_repository import ListingRepository
from app.schemas.listing import ListingCreate, ListingUpdate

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

    def list_host_listings(self, host: User) -> list[Listing]:
        return self._listings.list_by_host(host.id)

    def create_listing(self, payload: ListingCreate, host: User) -> Listing:
        image_urls = payload.image_urls or [payload.image_url]
        listing = Listing(
            host_id=host.id,
            title=payload.title.strip(),
            description=payload.description.strip(),
            location=payload.location.strip(),
            city=payload.city.strip(),
            country=payload.country.strip(),
            property_type=payload.property_type.strip(),
            price_per_night_cents=payload.price_per_night_cents,
            cleaning_fee_cents=payload.cleaning_fee_cents,
            max_guests=payload.max_guests,
            bedrooms=payload.bedrooms,
            beds=payload.beds,
            bathrooms=payload.bathrooms,
            image_url=payload.image_url.strip(),
            image_urls=image_urls,
            amenities=payload.amenities,
            rating=5.0,
            review_count=0,
            is_active=True,
        )
        created = self._listings.create(listing)
        loaded = self._listings.get_by_id(created.id, include_inactive=True)
        return loaded if loaded is not None else created

    def update_listing(self, listing_id: int, payload: ListingUpdate, actor: User) -> Listing:
        listing = self._listings.get_by_id(listing_id, include_inactive=True)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        if listing.host_id != actor.id:
            raise ForbiddenError(
                "You can only edit your own listings.",
                code="FORBIDDEN_LISTING_ACTION",
            )

        updates = payload.model_dump(exclude_unset=True)
        for field, value in updates.items():
            if isinstance(value, str):
                value = value.strip()
            setattr(listing, field, value)

        if "image_url" in updates and not listing.image_urls:
            listing.image_urls = [listing.image_url]

        updated = self._listings.update(listing)
        loaded = self._listings.get_by_id(updated.id, include_inactive=True)
        return loaded if loaded is not None else updated

    def deactivate_listing(self, listing_id: int, actor: User) -> Listing:
        listing = self._listings.get_by_id(listing_id, include_inactive=True)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        if listing.host_id != actor.id:
            raise ForbiddenError(
                "You can only remove your own listings.",
                code="FORBIDDEN_LISTING_ACTION",
            )
        listing.is_active = False
        return self._listings.update(listing)
