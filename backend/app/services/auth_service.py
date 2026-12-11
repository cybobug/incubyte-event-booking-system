"""Authentication business logic service."""

from typing import Protocol

from app.core.exceptions import ConflictException, UnauthorizedException
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import (
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)


class UserRepositoryProtocol(Protocol):
    """Abstraction for user persistence operations."""

    def get_by_email(self, email: str) -> User | None: ...

    def create(
        self,
        *,
        name: str,
        email: str,
        hashed_password: str,
        role: str = "user",
    ) -> User: ...


class AuthService:
    """Handles user registration and credential authentication."""

    def __init__(self, user_repository: UserRepositoryProtocol) -> None:
        self._user_repository = user_repository

    def register(self, payload: UserRegisterRequest) -> User:
        """Register a new user, rejecting duplicate emails with 409 Conflict."""
        existing = self._user_repository.get_by_email(payload.email)
        if existing is not None:
            raise ConflictException("A user with this email already exists")

        return self._user_repository.create(
            name=payload.name,
            email=payload.email,
            hashed_password=hash_password(payload.password),
            role=payload.role,
        )

    def login(self, payload: UserLoginRequest) -> TokenResponse:
        """Authenticate user credentials and issue a JWT bearer token."""
        user = self._user_repository.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedException("Invalid email or password")

        access_token = create_access_token(subject=str(user.id), role=user.role)
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse.model_validate(user),
        )
