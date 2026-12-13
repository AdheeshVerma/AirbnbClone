from app.core.errors import NotFoundError
from app.models.listing import Listing
from app.models.user import User
from app.models.wishlist import WishlistItem
from app.repositories.listing_repository import ListingRepository
from app.repositories.wishlist_repository import WishlistRepository


class WishlistService:
    def __init__(
        self,
        wishlist_repository: WishlistRepository,
        listing_repository: ListingRepository,
    ) -> None:
        self._wishlists = wishlist_repository
        self._listings = listing_repository

    def list_saved_listings(self, user: User) -> list[Listing]:
        return self._wishlists.list_listings_by_user(user.id)

    def list_saved_ids(self, user: User) -> list[int]:
        return self._wishlists.list_listing_ids_by_user(user.id)

    def add_listing(self, listing_id: int, user: User) -> WishlistItem:
        if self._listings.get_by_id(listing_id) is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        existing = self._wishlists.get_by_user_and_listing(user.id, listing_id)
        if existing is not None:
            return existing
        return self._wishlists.create(WishlistItem(user_id=user.id, listing_id=listing_id))

    def remove_listing(self, listing_id: int, user: User) -> None:
        existing = self._wishlists.get_by_user_and_listing(user.id, listing_id)
        if existing is not None:
            self._wishlists.delete(existing)
