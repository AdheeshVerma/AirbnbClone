from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.listing import Listing


class BookingRepository:
    """SQLAlchemy data access for Booking entities."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_id(self, booking_id: int) -> Booking | None:
        stmt = (
            select(Booking)
            .options(joinedload(Booking.listing), joinedload(Booking.guest))
            .where(Booking.id == booking_id)
        )
        return self._db.scalar(stmt)

    def has_overlapping_confirmed_booking(
        self,
        *,
        listing_id: int,
        check_in: date,
        check_out: date,
    ) -> bool:
        """Check if any confirmed booking overlaps [check_in, check_out)."""
        stmt = (
            select(Booking.id)
            .where(
                Booking.listing_id == listing_id,
                Booking.status == BookingStatus.CONFIRMED.value,
                Booking.check_in < check_out,
                Booking.check_out > check_in,
            )
            .limit(1)
        )
        return self._db.scalar(stmt) is not None

    def list_by_guest(self, guest_id: int) -> list[Booking]:
        stmt = (
            select(Booking)
            .options(joinedload(Booking.listing), joinedload(Booking.guest))
            .where(Booking.guest_id == guest_id)
            .order_by(Booking.check_in.desc(), Booking.id.desc())
        )
        return list(self._db.scalars(stmt).all())

    def list_by_host(self, host_id: int) -> list[Booking]:
        stmt = (
            select(Booking)
            .join(Listing, Booking.listing_id == Listing.id)
            .options(joinedload(Booking.listing), joinedload(Booking.guest))
            .where(Listing.host_id == host_id)
            .order_by(Booking.check_in.desc(), Booking.id.desc())
        )
        return list(self._db.scalars(stmt).all())

    def create(self, booking: Booking) -> Booking:
        self._db.add(booking)
        self._db.flush()
        self._db.commit()
        loaded = self.get_by_id(booking.id)
        return loaded if loaded is not None else booking

    def save(self, booking: Booking) -> Booking:
        self._db.add(booking)
        self._db.commit()
        loaded = self.get_by_id(booking.id)
        return loaded if loaded is not None else booking

    def rollback(self) -> None:
        self._db.rollback()
