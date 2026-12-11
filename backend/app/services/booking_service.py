"""Booking and seat management business logic service."""

from datetime import UTC, datetime
from typing import Protocol

from app.core.exceptions import (
    EntityNotFoundError,
    InsufficientSeatsError,
    InvalidBookingStateError,
    InvalidInputError,
    PermissionDeniedError,
)
from app.models.booking import Booking
from app.models.event import Event


def _validate_positive_int(value: int | float, field_name: str) -> int:
    """Validate that a numeric input is a strictly positive integer."""
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise InvalidInputError(f"{field_name} must be a positive integer")
    return value


class BookingRepositoryProtocol(Protocol):
    """Abstraction for booking persistence and atomic seat operations."""

    def get_by_id(self, booking_id: int) -> Booking | None: ...

    def get_event_by_id(self, event_id: int) -> Event | None: ...

    def list_by_user(self, user_id: int) -> list[Booking]: ...

    def create_booking_atomic(
        self,
        *,
        user_id: int,
        event_id: int,
        tickets: int,
        total_price: float,
    ) -> Booking | None: ...

    def cancel_booking_atomic(self, booking: Booking) -> Booking: ...

    def add_seats_atomic(self, event_id: int, seats: int) -> Event | None: ...


class BookingService:
    """Handles ticket booking, seat allocation, listing, and cancellation."""

    def __init__(self, booking_repository: BookingRepositoryProtocol) -> None:
        self._booking_repository = booking_repository

    def book_tickets(
        self, *, user_id: int, event_id: int, tickets: int | float
    ) -> Booking:
        """Book tickets for an upcoming event inside an atomic transaction."""
        ticket_count = _validate_positive_int(tickets, "tickets")

        event = self._booking_repository.get_event_by_id(event_id)
        if event is None:
            raise EntityNotFoundError("Event not found")

        if event.date_time <= datetime.now(UTC):
            raise InvalidBookingStateError("Cannot book tickets for a past event")

        if ticket_count > event.seats_available:
            raise InsufficientSeatsError("Not enough seats available")

        total_price = round(event.ticket_price * ticket_count, 2)
        booking = self._booking_repository.create_booking_atomic(
            user_id=user_id,
            event_id=event_id,
            tickets=ticket_count,
            total_price=total_price,
        )
        if booking is None:
            raise InsufficientSeatsError("Not enough seats available")
        return booking

    def add_seats(self, *, event_id: int, seats: int | float) -> Event:
        """Add seats to an event (admin operation)."""
        seat_count = _validate_positive_int(seats, "seats")
        updated_event = self._booking_repository.add_seats_atomic(
            event_id, seat_count
        )
        if updated_event is None:
            raise EntityNotFoundError("Event not found")
        return updated_event

    def list_user_bookings(self, user_id: int) -> list[Booking]:
        """Return all bookings owned by the given user."""
        return self._booking_repository.list_by_user(user_id)

    def cancel_booking(self, *, booking_id: int, user_id: int) -> Booking:
        """Cancel a confirmed booking before the event starts and restore seats."""
        booking = self._booking_repository.get_by_id(booking_id)
        if booking is None:
            raise EntityNotFoundError("Booking not found")

        if booking.user_id != user_id:
            raise PermissionDeniedError(
                "You do not have permission to cancel this booking"
            )

        if booking.status == "cancelled":
            raise InvalidBookingStateError("Booking is already cancelled")

        if booking.event.date_time <= datetime.now(UTC):
            raise InvalidBookingStateError(
                "Cannot cancel booking after the event has started"
            )

        return self._booking_repository.cancel_booking_atomic(booking)
