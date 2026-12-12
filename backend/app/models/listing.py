from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


class Listing(Base, TimestampMixin):
    __tablename__ = "listings"
    __table_args__ = (
        CheckConstraint("price_per_night_cents > 0", name="ck_listings_price_positive"),
        CheckConstraint("cleaning_fee_cents >= 0", name="ck_listings_cleaning_fee_non_negative"),
        CheckConstraint("max_guests > 0", name="ck_listings_max_guests_positive"),
        CheckConstraint("bedrooms >= 0", name="ck_listings_bedrooms_non_negative"),
        CheckConstraint("beds > 0", name="ck_listings_beds_positive"),
        CheckConstraint("bathrooms > 0", name="ck_listings_bathrooms_positive"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    host_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    city: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    country: Mapped[str] = mapped_column(String(80), nullable=False)
    property_type: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    price_per_night_cents: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    cleaning_fee_cents: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    max_guests: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    bedrooms: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    beds: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    bathrooms: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    image_urls: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    amenities: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    rating: Mapped[float] = mapped_column(Float, default=4.8, nullable=False)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)

    host: Mapped["User"] = relationship("User", back_populates="listings")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="listing")


from app.models.booking import Booking  # noqa: E402, F401
from app.models.user import User  # noqa: E402, F401
