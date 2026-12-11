"""Event management business logic service."""

from datetime import UTC, datetime
from typing import Any, Protocol

from app.core.exceptions import DuplicateEntityError, EntityNotFoundError
from app.models.event import Event
from app.schemas.event import EventCreateRequest, EventUpdateRequest


class EventRepositoryProtocol(Protocol):
    """Abstraction for event persistence operations."""

    def get_by_id(self, event_id: int) -> Event | None: ...

    def get_by_code(self, event_code: str) -> Event | None: ...

    def create(
        self,
        *,
        event_code: str,
        name: str,
        venue: str,
        category: str,
        date_time: datetime,
        ticket_price: float,
        seats_available: int,
    ) -> Event: ...

    def list_upcoming(self, now: datetime) -> list[Event]: ...

    def search(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ) -> list[Event]: ...

    def update(self, event: Event, updates: dict[str, Any]) -> Event: ...

    def delete(self, event: Event) -> None: ...


class EventService:
    """Handles event creation, querying, updating, and deletion."""

    def __init__(self, event_repository: EventRepositoryProtocol) -> None:
        self._event_repository = event_repository

    def create_event(self, payload: EventCreateRequest) -> Event:
        """Create a new event, rejecting duplicate event_code."""
        if self._event_repository.get_by_code(payload.event_code) is not None:
            raise DuplicateEntityError("An event with this event_code already exists")

        return self._event_repository.create(
            event_code=payload.event_code,
            name=payload.name,
            venue=payload.venue,
            category=payload.category,
            date_time=payload.date_time,
            ticket_price=payload.ticket_price,
            seats_available=payload.seats_available,
        )

    def list_upcoming_events(self) -> list[Event]:
        """Return all upcoming events ordered chronologically."""
        return self._event_repository.list_upcoming(datetime.now(UTC))

    def search_events(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ) -> list[Event]:
        """Search events using optional filter criteria."""
        return self._event_repository.search(
            name=name,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
        )

    def get_event(self, event_id: int) -> Event:
        """Fetch an event by ID or raise EntityNotFoundError."""
        event = self._event_repository.get_by_id(event_id)
        if event is None:
            raise EntityNotFoundError("Event not found")
        return event

    def update_event(self, event_id: int, payload: EventUpdateRequest) -> Event:
        """Update an existing event, validating uniqueness of event_code."""
        event = self.get_event(event_id)
        updates = payload.model_dump(exclude_unset=True)

        new_code = updates.get("event_code")
        if new_code is not None and new_code != event.event_code:
            existing = self._event_repository.get_by_code(new_code)
            if existing is not None:
                raise DuplicateEntityError(
                    "An event with this event_code already exists"
                )

        return self._event_repository.update(event, updates)

    def delete_event(self, event_id: int) -> None:
        """Delete an event by ID or raise 404 NotFoundException."""
        event = self.get_event(event_id)
        self._event_repository.delete(event)
