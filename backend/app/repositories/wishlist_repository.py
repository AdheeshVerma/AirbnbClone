from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.listing import Listing
from app.models.wishlist import WishlistItem


class WishlistRepository:
    """SQLAlchemy data access for saved wishlist items."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_user_and_listing(self, user_id: int, listing_id: int) -> WishlistItem | None:
        stmt = select(WishlistItem).where(
            WishlistItem.user_id == user_id,
            WishlistItem.listing_id == listing_id,
        )
        return self._db.scalar(stmt)

    def list_listings_by_user(self, user_id: int) -> list[Listing]:
        stmt = (
            select(Listing)
            .join(WishlistItem, WishlistItem.listing_id == Listing.id)
            .options(joinedload(Listing.host))
            .where(WishlistItem.user_id == user_id, Listing.is_active.is_(True))
            .order_by(WishlistItem.created_at.desc(), WishlistItem.id.desc())
        )
        return list(self._db.scalars(stmt).all())

    def list_listing_ids_by_user(self, user_id: int) -> list[int]:
        stmt = (
            select(WishlistItem.listing_id)
            .join(Listing, WishlistItem.listing_id == Listing.id)
            .where(WishlistItem.user_id == user_id, Listing.is_active.is_(True))
            .order_by(WishlistItem.created_at.desc())
        )
        return list(self._db.scalars(stmt).all())

    def create(self, item: WishlistItem) -> WishlistItem:
        self._db.add(item)
        self._db.commit()
        self._db.refresh(item)
        return item

    def delete(self, item: WishlistItem) -> None:
        self._db.delete(item)
        self._db.commit()
