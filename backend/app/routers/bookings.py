from typing import Annotated

from fastapi import APIRouter, Depends, Path, status

from app.api.deps import CurrentUser, get_booking_service
from app.schemas.booking import BookingCreate, BookingDetailResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.post("", response_model=BookingDetailResponse, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    current_user: CurrentUser,
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> BookingDetailResponse:
    booking = booking_service.create_booking(payload, guest=current_user)
    return BookingDetailResponse.model_validate(booking)


@router.get("/me", response_model=list[BookingDetailResponse])
def list_my_bookings(
    current_user: CurrentUser,
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> list[BookingDetailResponse]:
    bookings = booking_service.list_guest_bookings(guest=current_user)
    return [BookingDetailResponse.model_validate(b) for b in bookings]


@router.post("/{booking_id}/cancel", response_model=BookingDetailResponse)
def cancel_booking(
    booking_id: Annotated[int, Path(ge=1)],
    current_user: CurrentUser,
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> BookingDetailResponse:
    booking = booking_service.cancel_booking(booking_id, actor=current_user)
    return BookingDetailResponse.model_validate(booking)
