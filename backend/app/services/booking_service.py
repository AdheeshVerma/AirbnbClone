from datetime import date, datetime
from zoneinfo import ZoneInfo

from app.core.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.models.booking import Booking, BookingStatus
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.listing_repository import ListingRepository
from app.schemas.booking import BookingCreate
from app.services.notification_service import NotificationService


def calculate_booking_pricing(
    *,
    nightly_rate_cents: int,
    cleaning_fee_cents: int,
    nights: int,
    service_fee_rate_bps: int,
) -> tuple[int, int, int, int]:
    """Compute subtotal, cleaning fee, service fee, and total in integer cents."""
    subtotal_cents = nightly_rate_cents * nights
    service_fee_cents = (subtotal_cents * service_fee_rate_bps + 5000) // 10000
    total_price_cents = subtotal_cents + cleaning_fee_cents + service_fee_cents
    return subtotal_cents, cleaning_fee_cents, service_fee_cents, total_price_cents


class BookingService:
    """Use cases for booking creation, availability, and pricing."""

    def __init__(
        self,
        booking_repository: BookingRepository,
        listing_repository: ListingRepository,
        *,
        timezone: ZoneInfo,
        service_fee_rate_bps: int,
        notification_service: NotificationService | None = None,
    ) -> None:
        self._bookings = booking_repository
        self._listings = listing_repository
        self._timezone = timezone
        self._service_fee_rate_bps = service_fee_rate_bps
        self._notifications = notification_service

    def _today(self) -> date:
        return datetime.now(self._timezone).date()

    def create_booking(self, payload: BookingCreate, guest: User) -> Booking:
        today = self._today()
        if payload.check_in < today:
            raise ValidationError(
                "Check-in date cannot be in the past.",
                code="PAST_CHECK_IN",
            )
        if payload.check_out <= payload.check_in:
            raise ValidationError(
                "Check-out date must be after check-in date.",
                code="INVALID_DATE_RANGE",
            )

        listing = self._listings.get_by_id(payload.listing_id)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")

        if payload.guests > listing.max_guests:
            raise ValidationError(
                f"This stay accommodates up to {listing.max_guests} guests.",
                code="EXCEEDS_GUEST_CAPACITY",
            )

        try:
            has_conflict = self._bookings.has_overlapping_confirmed_booking(
                listing_id=listing.id,
                check_in=payload.check_in,
                check_out=payload.check_out,
            )
            if has_conflict:
                raise ConflictError(
                    "The property is unavailable for these dates.",
                    code="BOOKING_CONFLICT",
                )

            nights = (payload.check_out - payload.check_in).days
            subtotal_cents, cleaning_fee_cents, service_fee_cents, total_price_cents = (
                calculate_booking_pricing(
                    nightly_rate_cents=listing.price_per_night_cents,
                    cleaning_fee_cents=listing.cleaning_fee_cents,
                    nights=nights,
                    service_fee_rate_bps=self._service_fee_rate_bps,
                )
            )

            booking = Booking(
                listing_id=listing.id,
                guest_id=guest.id,
                check_in=payload.check_in,
                check_out=payload.check_out,
                guests=payload.guests,
                nights=nights,
                nightly_rate_cents=listing.price_per_night_cents,
                subtotal_cents=subtotal_cents,
                cleaning_fee_cents=cleaning_fee_cents,
                service_fee_cents=service_fee_cents,
                total_price_cents=total_price_cents,
                status=BookingStatus.CONFIRMED.value,
            )
            created = self._bookings.create(booking)
            if self._notifications is not None:
                self._notifications.notify(
                    user_id=guest.id,
                    kind="booking_confirmed",
                    title="Booking confirmed",
                    message=(
                        f"Your stay at {listing.title} "
                        f"({payload.check_in} to {payload.check_out}) is confirmed."
                    ),
                    link_url="/trips",
                )
                self._notifications.notify(
                    user_id=listing.host_id,
                    kind="new_booking",
                    title="New reservation received",
                    message=(
                        f"{guest.name} booked {listing.title} "
                        f"({payload.check_in} to {payload.check_out})."
                    ),
                    link_url="/host",
                )
            return created
        except Exception:
            self._bookings.rollback()
            raise

    def list_guest_bookings(self, guest: User) -> list[Booking]:
        return self._bookings.list_by_guest(guest.id)

    def list_host_bookings(self, host: User) -> list[Booking]:
        return self._bookings.list_by_host(host.id)

    def get_booked_date_ranges(self, listing_id: int) -> list[tuple[date, date]]:
        listing = self._listings.get_by_id(listing_id)
        if listing is None:
            raise NotFoundError("Listing not found.", code="LISTING_NOT_FOUND")
        return self._bookings.list_confirmed_date_ranges(
            listing_id=listing.id,
            from_date=self._today(),
        )

    def cancel_booking(self, booking_id: int, actor: User) -> Booking:
        booking = self._bookings.get_by_id(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found.", code="BOOKING_NOT_FOUND")
        if booking.guest_id != actor.id:
            raise ForbiddenError(
                "You can only cancel your own bookings.",
                code="FORBIDDEN_BOOKING_ACTION",
            )
        if booking.status == BookingStatus.CANCELLED.value:
            raise ConflictError(
                "This booking has already been cancelled.",
                code="BOOKING_ALREADY_CANCELLED",
            )
        booking.status = BookingStatus.CANCELLED.value
        updated = self._bookings.save(booking)
        if self._notifications is not None:
            listing = self._listings.get_by_id(booking.listing_id, include_inactive=True)
            title_label = listing.title if listing is not None else "your stay"
            self._notifications.notify(
                user_id=booking.guest_id,
                kind="booking_cancelled",
                title="Booking cancelled",
                message=f"Your reservation for {title_label} has been cancelled.",
                link_url="/trips",
            )
            if listing is not None and listing.host_id != actor.id:
                self._notifications.notify(
                    user_id=listing.host_id,
                    kind="booking_cancelled",
                    title="Reservation cancelled",
                    message=f"{actor.name} cancelled their booking for {title_label}.",
                    link_url="/host",
                )
        return updated
