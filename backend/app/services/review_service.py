from app.core.errors import ConflictError, ForbiddenError, NotFoundError
from app.models.review import Review
from app.models.user import User
from app.repositories.listing_repository import ListingRepository
from app.repositories.review_repository import ReviewRepository
from app.schemas.review import ReviewCreate, ReviewUpdate
from app.services.notification_service import NotificationService


class ReviewService:
    def __init__(
        self,
        review_repository: ReviewRepository,
        listing_repository: ListingRepository,
        *,
        notification_service: NotificationService | None = None,
    ) -> None:
        self._reviews = review_repository
        self._listings = listing_repository
        self._notifications = notification_service

    def _get_owned_review(self, review_id: int, actor: User, action: str) -> Review:
        review = self._reviews.get_by_id(review_id)
        if review is None:
            raise NotFoundError("Review not found.", code="REVIEW_NOT_FOUND")
        if review.author_id != actor.id:
            raise ForbiddenError(
                f"You can only {action} your own reviews.",
                code="FORBIDDEN_REVIEW_ACTION",
            )
        return review

    def list_listing_reviews(self, listing_id: int) -> list[Review]:
        if self._listings.get_by_id(listing_id) is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        return self._reviews.list_by_listing(listing_id)

    def create_review(self, listing_id: int, payload: ReviewCreate, author: User) -> Review:
        listing = self._listings.get_by_id(listing_id)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        if self._reviews.get_by_listing_and_author(listing_id, author.id) is not None:
            raise ConflictError(
                "You have already reviewed this listing. Edit your existing review instead.",
                code="REVIEW_ALREADY_EXISTS",
            )
        created = self._reviews.create(
            Review(
                listing_id=listing.id,
                author_id=author.id,
                rating=payload.rating,
                comment=payload.comment.strip(),
            ),
            listing,
        )
        if self._notifications is not None and listing.host_id != author.id:
            self._notifications.notify(
                user_id=listing.host_id,
                kind="new_review",
                title="New review received",
                message=f"{author.name} left a {payload.rating}-star review on {listing.title}.",
                link_url=f"/listing/{listing.id}#reviews",
            )
        return created

    def update_review(self, review_id: int, payload: ReviewUpdate, actor: User) -> Review:
        review = self._get_owned_review(review_id, actor, "edit")
        listing = self._listings.get_by_id(review.listing_id, include_inactive=True)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        updates = payload.model_dump(exclude_unset=True)
        if updates.get("rating") is not None:
            review.rating = updates["rating"]
        if updates.get("comment") is not None:
            review.comment = updates["comment"].strip()
        return self._reviews.update(review, listing)

    def delete_review(self, review_id: int, actor: User) -> None:
        review = self._get_owned_review(review_id, actor, "delete")
        listing = self._listings.get_by_id(review.listing_id, include_inactive=True)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        self._reviews.delete(review, listing)
