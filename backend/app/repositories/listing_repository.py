from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.listing import Listing


class ListingRepository:
    """SQLAlchemy data access for Listing entities."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_id(self, listing_id: int, *, include_inactive: bool = False) -> Listing | None:
        stmt = select(Listing).options(joinedload(Listing.host)).where(Listing.id == listing_id)
        if not include_inactive:
            stmt = stmt.where(Listing.is_active.is_(True))
        return self._db.scalar(stmt)

    def list_filtered(
        self,
        *,
        location: str | None = None,
        min_price_cents: int | None = None,
        max_price_cents: int | None = None,
        guests: int | None = None,
        property_type: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> tuple[list[Listing], int]:
        filters: list[ColumnElement[bool]] = [Listing.is_active.is_(True)]

        if location:
            pattern = f"%{location.strip()}%"
            filters.append(
                or_(
                    Listing.location.ilike(pattern),
                    Listing.city.ilike(pattern),
                    Listing.country.ilike(pattern),
                    Listing.title.ilike(pattern),
                )
            )
        if min_price_cents is not None:
            filters.append(Listing.price_per_night_cents >= min_price_cents)
        if max_price_cents is not None:
            filters.append(Listing.price_per_night_cents <= max_price_cents)
        if guests is not None:
            filters.append(Listing.max_guests >= guests)
        if property_type:
            filters.append(Listing.property_type.ilike(property_type.strip()))

        count_stmt = select(func.count(Listing.id)).where(*filters)
        total = int(self._db.scalar(count_stmt) or 0)

        offset = (page - 1) * page_size
        stmt = (
            select(Listing)
            .where(*filters)
            .order_by(Listing.created_at.desc(), Listing.id.asc())
            .offset(offset)
            .limit(page_size)
        )
        items = list(self._db.scalars(stmt).all())
        return items, total

    def list_by_host(self, host_id: int) -> list[Listing]:
        stmt = (
            select(Listing)
            .where(Listing.host_id == host_id, Listing.is_active.is_(True))
            .order_by(Listing.created_at.desc(), Listing.id.desc())
        )
        return list(self._db.scalars(stmt).all())

    def create(self, listing: Listing) -> Listing:
        self._db.add(listing)
        self._db.commit()
        self._db.refresh(listing)
        return listing

    def update(self, listing: Listing) -> Listing:
        return self.create(listing)

    def has_active_listing_with_image(self, storage_ref: str) -> bool:
        stmt = select(Listing.id, Listing.image_url, Listing.image_urls).where(
            Listing.is_active.is_(True)
        )
        for _listing_id, cover, gallery in self._db.execute(stmt).all():
            if cover == storage_ref or (gallery and storage_ref in gallery):
                return True
        return False
