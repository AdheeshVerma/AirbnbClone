from datetime import date
from enum import StrEnum

from sqlalchemy import CheckConstraint, Date, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


class BookingStatus(StrEnum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


class Booking(Base, TimestampMixin):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("check_out > check_in", name="ck_bookings_valid_date_range"),
        CheckConstraint("guests > 0", name="ck_bookings_guests_positive"),
        CheckConstraint("nights > 0", name="ck_bookings_nights_positive"),
        CheckConstraint("subtotal_cents > 0", name="ck_bookings_subtotal_positive"),
        CheckConstraint("cleaning_fee_cents >= 0", name="ck_bookings_cleaning_fee_non_negative"),
        CheckConstraint("service_fee_cents >= 0", name="ck_bookings_service_fee_non_negative"),
        CheckConstraint("total_price_cents > 0", name="ck_bookings_total_positive"),
        CheckConstraint(
            "status IN ('confirmed', 'cancelled')",
            name="ck_bookings_valid_status",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    listing_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("listings.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    guest_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    check_in: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    check_out: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    guests: Mapped[int] = mapped_column(Integer, nullable=False)
    nights: Mapped[int] = mapped_column(Integer, nullable=False)
    nightly_rate_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    subtotal_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    cleaning_fee_cents: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    service_fee_cents: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_price_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), default=BookingStatus.CONFIRMED.value, nullable=False, index=True
    )

    listing: Mapped["Listing"] = relationship("Listing", back_populates="bookings")
    guest: Mapped["User"] = relationship("User", back_populates="bookings")


from app.models.listing import Listing  # noqa: E402, F401
from app.models.user import User  # noqa: E402, F401
