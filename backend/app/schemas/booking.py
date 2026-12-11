"""Pydantic schemas for booking and seat management requests and responses."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.event import EventResponse


class BookTicketsRequest(BaseModel):
    """Payload for booking tickets for an event."""

    tickets: int | float


class AddSeatsRequest(BaseModel):
    """Payload for adding seats to an event."""

    seats: int | float


class BookingResponse(BaseModel):
    """Booking summary returned on creation and cancellation."""

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str

    model_config = ConfigDict(from_attributes=True)


class BookingWithEventResponse(BookingResponse):
    """Booking details including nested event information."""

    event: EventResponse
