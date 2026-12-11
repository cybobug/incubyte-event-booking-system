"""Data access repository for User persistence."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


class UserRepository:
    """Encapsulates SQLAlchemy queries and persistence for User entities."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_email(self, email: str) -> User | None:
        """Return a user matching the given email, or None if not found."""
        stmt = select(User).where(User.email == email)
        return self._session.scalar(stmt)

    def get_by_id(self, user_id: int) -> User | None:
        """Return a user matching the given primary key ID, or None if not found."""
        stmt = select(User).where(User.id == user_id)
        return self._session.scalar(stmt)

    def create(
        self,
        *,
        name: str,
        email: str,
        hashed_password: str,
        role: str = "user",
    ) -> User:
        """Persist and return a new User record."""
        user = User(
            name=name,
            email=email,
            hashed_password=hashed_password,
            role=role,
        )
        self._session.add(user)
        self._session.commit()
        self._session.refresh(user)
        return user
