"""Data access repository for Booking persistence and atomic seat updates."""

from datetime import UTC, datetime

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking
from app.models.event import Event


class BookingRepository:
    """Encapsulates SQLAlchemy queries and atomic transactions for bookings."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_id(self, booking_id: int) -> Booking | None:
        """Return a booking with its associated event, or None if not found."""
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.id == booking_id)
        )
        return self._session.scalar(stmt)

    def get_event_by_id(self, event_id: int) -> Event | None:
        """Return an event by ID, or None if not found."""
        return self._session.scalar(select(Event).where(Event.id == event_id))

    def list_by_user(self, user_id: int) -> list[Booking]:
        """Return all bookings for a specific user ordered newest first."""
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(self._session.scalars(stmt).all())

    def create_booking_atomic(
        self,
        *,
        user_id: int,
        event_id: int,
        tickets: int,
        total_price: float,
    ) -> Booking | None:
        """Atomically deduct seats and insert a confirmed booking in one transaction.

        Returns the created Booking, or None if insufficient seats were available.
        """
        try:
            deduct_stmt = (
                update(Event)
                .where(Event.id == event_id, Event.seats_available >= tickets)
                .values(seats_available=Event.seats_available - tickets)
            )
            result = self._session.execute(deduct_stmt)
            if result.rowcount == 0:
                self._session.rollback()
                return None

            booking = Booking(
                user_id=user_id,
                event_id=event_id,
                tickets=tickets,
                total_price=total_price,
                booked_at=datetime.now(UTC),
                status="confirmed",
            )
            self._session.add(booking)
            self._session.commit()
            self._session.refresh(booking)
            return booking
        except Exception:
            self._session.rollback()
            raise

    def cancel_booking_atomic(self, booking: Booking) -> Booking:
        """Atomically mark booking as cancelled and restore event seats in one transaction."""
        try:
            booking.status = "cancelled"
            restore_stmt = (
                update(Event)
                .where(Event.id == booking.event_id)
                .values(seats_available=Event.seats_available + booking.tickets)
            )
            self._session.execute(restore_stmt)
            self._session.commit()
            self._session.refresh(booking)
            return booking
        except Exception:
            self._session.rollback()
            raise

    def add_seats_atomic(self, event_id: int, seats: int) -> Event | None:
        """Atomically increment seats_available for an event and return the updated Event."""
        try:
            stmt = (
                update(Event)
                .where(Event.id == event_id)
                .values(seats_available=Event.seats_available + seats)
            )
            result = self._session.execute(stmt)
            if result.rowcount == 0:
                self._session.rollback()
                return None
            self._session.commit()
            return self.get_event_by_id(event_id)
        except Exception:
            self._session.rollback()
            raise
