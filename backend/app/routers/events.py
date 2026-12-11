"""Event management API endpoints."""

from datetime import datetime

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_admin
from app.database import get_db
from app.models.user import User
from app.repositories.event_repository import EventRepository
from app.schemas.event import (
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
)
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["Events"])


def get_event_service(db: Session = Depends(get_db)) -> EventService:
    """Dependency provider constructing EventService with EventRepository."""
    return EventService(EventRepository(db))


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: EventCreateRequest,
    _admin: User = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Create a new event (admin only)."""
    event = event_service.create_event(payload)
    return EventResponse.model_validate(event)


@router.get(
    "",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def list_upcoming_events(
    _current_user: User = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """List upcoming events ordered chronologically."""
    events = event_service.list_upcoming_events()
    return [EventResponse.model_validate(event) for event in events]


@router.get(
    "/search",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    _current_user: User = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """Search events by name, venue, category, date range, and price range."""
    events = event_service.search_events(
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
    )
    return [EventResponse.model_validate(event) for event in events]


@router.get(
    "/{event_id}",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def get_event(
    event_id: int,
    _current_user: User = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Retrieve a single event by ID."""
    event = event_service.get_event(event_id)
    return EventResponse.model_validate(event)


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def update_event(
    event_id: int,
    payload: EventUpdateRequest,
    _admin: User = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Update an existing event (admin only)."""
    event = event_service.update_event(event_id, payload)
    return EventResponse.model_validate(event)


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_event(
    event_id: int,
    _admin: User = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> Response:
    """Delete an event by ID (admin only)."""
    event_service.delete_event(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
