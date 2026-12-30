from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.datastructures import MutableHeaders

from app.api.reports import router as reports_router
from app.api.videos import router as videos_router
from app.core.config import get_settings
from app.core.database import init_db
from app.services.indexer import register_indexer
from app.services.telegram import telegram_manager

logger = logging.getLogger(__name__)


class SecurityHeadersMiddleware:
    """Pure ASGI middleware to attach security headers without buffering StreamingResponse."""

    def __init__(self, app: Any) -> None:
        self.app = app

    async def __call__(self, scope: Any, receive: Any, send: Any) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message: Any) -> None:
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                headers.setdefault("X-Content-Type-Options", "nosniff")
            await send(message)

        await self.app(scope, receive, send_with_headers)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize storage, database tables, and the Telethon bot client."""
    settings = get_settings()
    if settings.is_production and settings.JWT_SECRET == "change_me_in_production":
        if settings.APP_PASSWORD_HASH:
            raise RuntimeError("JWT_SECRET must be changed from default in production.")
        logger.warning("JWT_SECRET is still set to the default placeholder in production.")
    settings.THUMBNAILS_DIR.mkdir(parents=True, exist_ok=True)
    await init_db()
    await telegram_manager.start()
    register_indexer(telegram_manager.client)
    try:
        yield
    finally:
        await telegram_manager.stop()


_settings = get_settings()
app = FastAPI(
    title="Juvies Streaming API",
    version="0.1.0",
    lifespan=lifespan,
    docs_url=None if _settings.is_production else "/docs",
    redoc_url=None if _settings.is_production else "/redoc",
    openapi_url=None if _settings.is_production else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.CORS_ORIGINS,
    allow_origin_regex=None if _settings.is_production else r".*",
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Range"],
    expose_headers=["Content-Range", "Accept-Ranges", "Content-Length", "Content-Disposition"],
)
app.add_middleware(SecurityHeadersMiddleware)

app.include_router(videos_router)
app.include_router(reports_router)


@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    """Return service health status."""
    return {"status": "ok"}
