from typing import Annotated

from fastapi import APIRouter, Depends, Path, status

from app.api.deps import CurrentUser, get_booking_service, get_media_service
from app.schemas.booking import BookingCreate, BookingDetailResponse
from app.services.booking_service import BookingService
from app.services.media_service import MediaService

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


def _sign_booking(booking: object, media_service: MediaService) -> BookingDetailResponse:
    detail = BookingDetailResponse.model_validate(booking)
    signed_listing = detail.listing.model_copy(
        update={"image_url": media_service.resolve_image_url(detail.listing.image_url)}
    )
    return detail.model_copy(update={"listing": signed_listing})


@router.post("", response_model=BookingDetailResponse, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    current_user: CurrentUser,
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> BookingDetailResponse:
    booking = booking_service.create_booking(payload, guest=current_user)
    return _sign_booking(booking, media_service)


@router.get("/me", response_model=list[BookingDetailResponse])
def list_my_bookings(
    current_user: CurrentUser,
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> list[BookingDetailResponse]:
    bookings = booking_service.list_guest_bookings(guest=current_user)
    return [_sign_booking(b, media_service) for b in bookings]


@router.post("/{booking_id}/cancel", response_model=BookingDetailResponse)
def cancel_booking(
    booking_id: Annotated[int, Path(ge=1)],
    current_user: CurrentUser,
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> BookingDetailResponse:
    booking = booking_service.cancel_booking(booking_id, actor=current_user)
    return _sign_booking(booking, media_service)
