"""FastAPI application entrypoint."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

import app.models  # noqa: F401 - ensure ORM models are registered on Base.metadata
from app.core.config import settings
from app.core.exceptions import AppException
from app.routers.auth import router as auth_router
from app.routers.bookings import router as bookings_router
from app.routers.events import router as events_router


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(title=settings.APP_NAME)

    @application.exception_handler(AppException)
    def handle_app_exception(_request: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message},
        )

    @application.get("/health", tags=["Health"])
    def health_check() -> dict[str, str]:
        """Return service health status."""
        return {"status": "ok"}

    application.include_router(auth_router)
    application.include_router(events_router)
    application.include_router(bookings_router)

    return application


app = create_app()
