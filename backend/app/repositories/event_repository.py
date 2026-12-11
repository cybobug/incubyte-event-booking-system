"""Data access repository for Event persistence and querying."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.event import Event


def _to_utc(dt: datetime) -> datetime:
    """Normalize a datetime to timezone-aware UTC."""
    return dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)


class EventRepository:
    """Encapsulates SQLAlchemy queries and persistence for Event entities."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_id(self, event_id: int) -> Event | None:
        """Return an event by primary key ID, or None if not found."""
        return self._session.scalar(select(Event).where(Event.id == event_id))

    def get_by_code(self, event_code: str) -> Event | None:
        """Return an event by unique event_code, or None if not found."""
        return self._session.scalar(
            select(Event).where(Event.event_code == event_code)
        )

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
    ) -> Event:
        """Persist and return a new Event record."""
        event = Event(
            event_code=event_code,
            name=name,
            venue=venue,
            category=category,
            date_time=_to_utc(date_time),
            ticket_price=ticket_price,
            seats_available=seats_available,
        )
        self._session.add(event)
        self._session.commit()
        self._session.refresh(event)
        return event

    def list_upcoming(self, now: datetime) -> list[Event]:
        """Return upcoming events (date_time > now) ordered chronologically."""
        stmt = (
            select(Event)
            .where(Event.date_time > _to_utc(now))
            .order_by(Event.date_time.asc())
        )
        return list(self._session.scalars(stmt).all())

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
    ) -> list[Event]:
        """Filter events by optional name, venue, category, date range, and price range."""
        stmt = select(Event)

        if name is not None:
            stmt = stmt.where(Event.name.ilike(f"%{name}%"))
        if venue is not None:
            stmt = stmt.where(Event.venue.ilike(f"%{venue}%"))
        if category is not None:
            stmt = stmt.where(Event.category.ilike(f"%{category}%"))
        if start_date is not None:
            stmt = stmt.where(Event.date_time >= _to_utc(start_date))
        if end_date is not None:
            stmt = stmt.where(Event.date_time <= _to_utc(end_date))
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)

        stmt = stmt.order_by(Event.date_time.asc())
        return list(self._session.scalars(stmt).all())

    def update(self, event: Event, updates: dict[str, Any]) -> Event:
        """Apply field updates to an existing Event and persist changes."""
        for field, value in updates.items():
            if field == "date_time" and isinstance(value, datetime):
                value = _to_utc(value)
            setattr(event, field, value)

        self._session.commit()
        self._session.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        """Delete an Event record from the database."""
        self._session.delete(event)
        self._session.commit()
