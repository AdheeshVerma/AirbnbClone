from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.user import UserPublic


class ListingBase(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=10, max_length=4000)
    location: str = Field(min_length=2, max_length=160)
    city: str = Field(min_length=2, max_length=80)
    country: str = Field(min_length=2, max_length=80)
    property_type: str = Field(min_length=2, max_length=60)
    price_per_night_cents: int = Field(gt=0, description="Nightly price in integer cents")
    cleaning_fee_cents: int = Field(default=0, ge=0)
    max_guests: int = Field(gt=0, le=32)
    bedrooms: int = Field(default=1, ge=0, le=30)
    beds: int = Field(default=1, gt=0, le=50)
    bathrooms: float = Field(default=1.0, gt=0, le=30)
    image_url: str = Field(min_length=1, max_length=500)
    image_urls: list[str] = Field(default_factory=list)
    amenities: list[str] = Field(default_factory=list)


class ListingCreate(ListingBase):
    pass


class ListingUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=160)
    description: str | None = Field(default=None, min_length=10, max_length=4000)
    location: str | None = Field(default=None, min_length=2, max_length=160)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    country: str | None = Field(default=None, min_length=2, max_length=80)
    property_type: str | None = Field(default=None, min_length=2, max_length=60)
    price_per_night_cents: int | None = Field(default=None, gt=0)
    cleaning_fee_cents: int | None = Field(default=None, ge=0)
    max_guests: int | None = Field(default=None, gt=0, le=32)
    bedrooms: int | None = Field(default=None, ge=0, le=30)
    beds: int | None = Field(default=None, gt=0, le=50)
    bathrooms: float | None = Field(default=None, gt=0, le=30)
    image_url: str | None = Field(default=None, min_length=1, max_length=500)
    image_urls: list[str] | None = None
    amenities: list[str] | None = None
    is_active: bool | None = None


class ListingSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    host_id: int
    title: str
    location: str
    city: str
    country: str
    property_type: str
    price_per_night_cents: int
    cleaning_fee_cents: int
    max_guests: int
    bedrooms: int
    beds: int
    bathrooms: float
    image_url: str
    rating: float
    review_count: int
    is_active: bool


class ListingDetail(ListingSummary):
    description: str
    image_urls: list[str]
    amenities: list[str]
    created_at: datetime
    updated_at: datetime
    host: UserPublic


class BookedDateRange(BaseModel):
    check_in: date
    check_out: date
