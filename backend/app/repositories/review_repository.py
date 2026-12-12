from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.listing import Listing
from app.models.review import Review


class ReviewRepository:
    """SQLAlchemy data access for listing reviews."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_id(self, review_id: int) -> Review | None:
        stmt = select(Review).options(joinedload(Review.author)).where(Review.id == review_id)
        return self._db.scalar(stmt)

    def get_by_listing_and_author(self, listing_id: int, author_id: int) -> Review | None:
        stmt = (
            select(Review)
            .options(joinedload(Review.author))
            .where(Review.listing_id == listing_id, Review.author_id == author_id)
        )
        return self._db.scalar(stmt)

    def list_by_listing(self, listing_id: int) -> list[Review]:
        stmt = (
            select(Review)
            .options(joinedload(Review.author))
            .where(Review.listing_id == listing_id)
            .order_by(Review.created_at.desc(), Review.id.desc())
        )
        return list(self._db.scalars(stmt).all())

    def compute_stats_for_listing(self, listing_id: int) -> tuple[float, int]:
        stmt = select(func.avg(Review.rating), func.count(Review.id)).where(
            Review.listing_id == listing_id
        )
        row = self._db.execute(stmt).one()
        avg_val = float(row[0]) if row[0] is not None else 0.0
        count_val = int(row[1] or 0)
        return round(avg_val, 2), count_val

    def sync_listing_stats(self, listing: Listing, *, avg_rating: float, count: int) -> None:
        listing.rating = avg_rating
        listing.review_count = count
        self._db.add(listing)

    def create(self, review: Review, listing: Listing) -> Review:
        self._db.add(review)
        self._db.flush()
        avg_rating, count = self.compute_stats_for_listing(listing.id)
        self.sync_listing_stats(listing, avg_rating=avg_rating, count=count)
        self._db.commit()
        loaded = self.get_by_id(review.id)
        return loaded if loaded is not None else review

    def update(self, review: Review, listing: Listing) -> Review:
        self._db.add(review)
        self._db.flush()
        avg_rating, count = self.compute_stats_for_listing(listing.id)
        self.sync_listing_stats(listing, avg_rating=avg_rating, count=count)
        self._db.commit()
        loaded = self.get_by_id(review.id)
        return loaded if loaded is not None else review

    def delete(self, review: Review, listing: Listing) -> None:
        self._db.delete(review)
        self._db.flush()
        avg_rating, count = self.compute_stats_for_listing(listing.id)
        self.sync_listing_stats(listing, avg_rating=avg_rating, count=count)
        self._db.commit()
