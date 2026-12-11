"""Pure domain exceptions decoupled from HTTP transport concerns."""


class DomainError(Exception):
    """Base class for all domain-level errors."""

    def __init__(self, message: str) -> None:
        self.message = message
        super().__init__(message)


class DuplicateEntityError(DomainError):
    """Raised when attempting to create or update an entity with a duplicate unique key."""


class EntityNotFoundError(DomainError):
    """Raised when a requested domain entity cannot be found."""


class InsufficientSeatsError(DomainError):
    """Raised when requested ticket count exceeds available seats."""


class InvalidBookingStateError(DomainError):
    """Raised when a booking or event state prohibits the requested operation."""


class InvalidInputError(DomainError):
    """Raised when domain-level input validation fails."""


class AuthenticationError(DomainError):
    """Raised when authentication credentials or tokens are invalid."""


class PermissionDeniedError(DomainError):
    """Raised when an actor lacks authorization for an operation."""
