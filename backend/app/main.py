"""FastAPI application entrypoint."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import app.models  # noqa: F401 - ensure ORM models are registered on Base.metadata
from app.core.config import settings
from app.core.exceptions import (
    AuthenticationError,
    DomainError,
    DuplicateEntityError,
    EntityNotFoundError,
    InsufficientSeatsError,
    InvalidBookingStateError,
    InvalidInputError,
    PermissionDeniedError,
)
from app.database import Base, engine
from app.routers.auth import router as auth_router
from app.routers.bookings import router as bookings_router
from app.routers.events import router as events_router
from seed import seed_database

DOMAIN_EXCEPTION_STATUS_MAP: dict[type[DomainError], int] = {
    DuplicateEntityError: status.HTTP_409_CONFLICT,
    EntityNotFoundError: status.HTTP_404_NOT_FOUND,
    InsufficientSeatsError: status.HTTP_400_BAD_REQUEST,
    InvalidBookingStateError: status.HTTP_400_BAD_REQUEST,
    InvalidInputError: status.HTTP_400_BAD_REQUEST,
    AuthenticationError: status.HTTP_401_UNAUTHORIZED,
    PermissionDeniedError: status.HTTP_403_FORBIDDEN,
}


def _register_exception_handlers(application: FastAPI) -> None:
    """Map pure domain exceptions to HTTP responses centrally."""

    @application.exception_handler(DomainError)
    def handle_domain_error(_request: Request, exc: DomainError) -> JSONResponse:
        status_code = DOMAIN_EXCEPTION_STATUS_MAP.get(
            type(exc), status.HTTP_400_BAD_REQUEST
        )
        return JSONResponse(
            status_code=status_code,
            content={"detail": exc.message},
        )


@asynccontextmanager
async def lifespan(_application: FastAPI) -> AsyncIterator[None]:
    """Ensure tables exist and demo seed data is populated on startup."""
    Base.metadata.create_all(bind=engine)
    seed_database()
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    _register_exception_handlers(application)

    @application.get("/health", tags=["Health"])
    def health_check() -> dict[str, str]:
        """Return service health status."""
        return {"status": "ok"}

    application.include_router(auth_router)
    application.include_router(events_router)
    application.include_router(bookings_router)

    return application


app = create_app()
