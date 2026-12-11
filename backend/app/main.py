"""FastAPI application entrypoint."""

from fastapi import FastAPI

from app.core.config import settings


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(title=settings.APP_NAME)

    @application.get("/health", tags=["Health"])
    def health_check() -> dict[str, str]:
        """Return service health status."""
        return {"status": "ok"}

    return application


app = create_app()
