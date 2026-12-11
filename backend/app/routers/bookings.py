"""Booking and seat management API endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_admin
from app.database import get_db
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.schemas.booking import (
    AddSeatsRequest,
    BookingResponse,
    BookingWithEventResponse,
    BookTicketsRequest,
)
from app.schemas.event import EventResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api", tags=["Bookings"])


def get_booking_service(db: Session = Depends(get_db)) -> BookingService:
    """Dependency provider constructing BookingService with BookingRepository."""
    return BookingService(BookingRepository(db))


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_tickets(
    event_id: int,
    payload: BookTicketsRequest,
    current_user: User = Depends(get_current_user),
    booking_service: BookingService = Depends(get_booking_service),
) -> BookingResponse:
    """Book tickets for an upcoming event."""
    booking = booking_service.book_tickets(
        user_id=current_user.id,
        event_id=event_id,
        tickets=payload.tickets,
    )
    return BookingResponse.model_validate(booking)


@router.post(
    "/events/{event_id}/add-seats",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _admin: User = Depends(require_admin),
    booking_service: BookingService = Depends(get_booking_service),
) -> EventResponse:
    """Add seats to an event (admin only)."""
    event = booking_service.add_seats(event_id=event_id, seats=payload.seats)
    return EventResponse.model_validate(event)


@router.get(
    "/bookings/me",
    response_model=list[BookingWithEventResponse],
    status_code=status.HTTP_200_OK,
)
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    booking_service: BookingService = Depends(get_booking_service),
) -> list[BookingWithEventResponse]:
    """Return all bookings for the authenticated user."""
    bookings = booking_service.list_user_bookings(current_user.id)
    return [BookingWithEventResponse.model_validate(b) for b in bookings]


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    booking_service: BookingService = Depends(get_booking_service),
) -> BookingResponse:
    """Cancel a booking owned by the authenticated user before event start."""
    booking = booking_service.cancel_booking(
        booking_id=booking_id,
        user_id=current_user.id,
    )
    return BookingResponse.model_validate(booking)
