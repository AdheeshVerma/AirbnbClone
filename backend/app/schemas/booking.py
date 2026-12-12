from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.booking import BookingStatus
from app.schemas.listing import ListingSummary
from app.schemas.user import UserPublic


class BookingCreate(BaseModel):
    listing_id: int = Field(gt=0)
    check_in: date
    check_out: date
    guests: int = Field(gt=0, le=32)

    @model_validator(mode="after")
    def validate_date_range(self) -> "BookingCreate":
        if self.check_out <= self.check_in:
            raise ValueError("Check-out date must be after check-in date.")
        return self


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    listing_id: int
    guest_id: int
    check_in: date
    check_out: date
    guests: int
    nights: int
    nightly_rate_cents: int
    subtotal_cents: int
    cleaning_fee_cents: int
    service_fee_cents: int
    total_price_cents: int
    status: BookingStatus
    created_at: datetime
    updated_at: datetime


class BookingDetailResponse(BookingResponse):
    listing: ListingSummary
    guest: UserPublic
