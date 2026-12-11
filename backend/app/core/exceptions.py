"""Application-level domain and HTTP-mapped exceptions."""


class AppException(Exception):
    """Base exception for domain and application errors."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class ConflictException(AppException):
    """Raised when a resource conflicts with existing state (HTTP 409)."""

    def __init__(self, message: str = "Resource conflict") -> None:
        super().__init__(message=message, status_code=409)


class UnauthorizedException(AppException):
    """Raised when authentication fails or is missing (HTTP 401)."""

    def __init__(self, message: str = "Unauthorized") -> None:
        super().__init__(message=message, status_code=401)


class ForbiddenException(AppException):
    """Raised when an authenticated user lacks required permissions (HTTP 403)."""

    def __init__(self, message: str = "Forbidden") -> None:
        super().__init__(message=message, status_code=403)


class NotFoundException(AppException):
    """Raised when a requested resource does not exist (HTTP 404)."""

    def __init__(self, message: str = "Resource not found") -> None:
        super().__init__(message=message, status_code=404)


class BadRequestException(AppException):
    """Raised when a business rule or input validation fails (HTTP 400)."""

    def __init__(self, message: str = "Bad request") -> None:
        super().__init__(message=message, status_code=400)


