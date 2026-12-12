"""Idempotent database seed script for demo accounts and upcoming events."""

from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

import app.models  # noqa: F401 - register all ORM models on Base.metadata
from app.core.security import hash_password
from app.database import Base, SessionLocal, engine
from app.repositories.event_repository import EventRepository
from app.repositories.user_repository import UserRepository


def _seed_users(session: Session) -> None:
    """Create demo admin and standard user accounts if absent."""
    user_repo = UserRepository(session)
    demo_users = [
        ("Demo Admin", "admin@incubyte.co", "Admin@123", "admin"),
        ("Demo User", "user@incubyte.co", "User@123", "user"),
    ]
    for name, email, password, role in demo_users:
        if user_repo.get_by_email(email) is None:
            user_repo.create(
                name=name,
                email=email,
                hashed_password=hash_password(password),
                role=role,
            )


def _seed_events(session: Session) -> None:
    """Create 6 realistic upcoming events across concert, conference, sports, and theatre."""
    event_repo = EventRepository(session)
    now = datetime.now(UTC)

    demo_events = [
        {
            "event_code": "CON-2027-01",
            "name": "Symphony Under the Stars",
            "venue": "Royal Amphitheatre",
            "category": "concert",
            "date_time": now + timedelta(days=7),
            "ticket_price": 79.00,
            "seats_available": 250,
        },
        {
            "event_code": "CONF-2027-01",
            "name": "Software Craftsmanship Summit",
            "venue": "Tech Innovation Center",
            "category": "conference",
            "date_time": now + timedelta(days=12),
            "ticket_price": 199.00,
            "seats_available": 180,
        },
        {
            "event_code": "SPT-2027-01",
            "name": "Championship Finals: City vs United",
            "venue": "National Stadium",
            "category": "sports",
            "date_time": now + timedelta(days=18),
            "ticket_price": 120.00,
            "seats_available": 500,
        },
        {
            "event_code": "THT-2027-01",
            "name": "The Tempest — Modern Stage Revival",
            "venue": "Grand Civic Playhouse",
            "category": "theatre",
            "date_time": now + timedelta(days=21),
            "ticket_price": 65.00,
            "seats_available": 120,
        },
        {
            "event_code": "CON-2027-02",
            "name": "Midnight Indie & Jazz Showcase",
            "venue": "Blue Note Pavilion",
            "category": "concert",
            "date_time": now + timedelta(days=28),
            "ticket_price": 49.50,
            "seats_available": 140,
        },
        {
            "event_code": "CONF-2027-02",
            "name": "Cloud & AI Engineering Forum",
            "venue": "Metropolis Convention Hall",
            "category": "conference",
            "date_time": now + timedelta(days=35),
            "ticket_price": 249.00,
            "seats_available": 300,
        },
    ]

    for event_data in demo_events:
        if event_repo.get_by_code(str(event_data["event_code"])) is None:
            event_repo.create(**event_data)


def seed_database(session: Session | None = None) -> None:
    """Create tables if needed and populate demo accounts and events idempotently."""
    if session is not None:
        _seed_users(session)
        _seed_events(session)
        return

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        _seed_users(db)
        _seed_events(db)
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
    print("Database seeded successfully.")
