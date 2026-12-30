from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings loaded from environment variables / .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Telegram / MTProto
    TELEGRAM_API_ID: int
    TELEGRAM_API_HASH: str
    TELEGRAM_BOT_TOKEN: str
    TELETHON_STRING_SESSION: str = ""

    # Ingestion allowlists
    ALLOWED_CHANNELS: dict[int, str] = {}
    ALLOWED_UPLOADER_IDS: list[int] = []

    # TMDB
    TMDB_API_KEY: str = ""

    # Auth & Security
    APP_PASSWORD_HASH: str = ""
    JWT_SECRET: str = "change_me_in_production"
    STREAM_URL_TTL_SECONDS: int = 14400  # 4 hours
    ADMIN_CONTACT_EMAIL: str = "admin@example.com"
    ADMIN_TELEGRAM_ID: int | None = None
    ADMIN_API_TOKEN: str = ""
    TRUSTED_PROXIES: list[str] = ["127.0.0.1", "::1"]

    # Scaling & Streaming Limits
    TELEGRAM_EXTRA_BOT_TOKENS: list[str] = []
    MAX_CONCURRENT_TG_FETCHES: int = 24
    # Max simultaneous 2 MB Telegram batch fetches per IP (queues fairly instead of 429; 0 = unlimited)
    MAX_STREAMS_PER_IP: int = 8
    CATALOG_CACHE_TTL_SECONDS: int = 30

    # Storage & Runtime
    DATABASE_URL: str = "sqlite+aiosqlite:///./data/juvies.db"
    THUMBNAILS_DIR: Path = Path("./data/thumbnails")
    ENVIRONMENT: str = "development"
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    @property
    def allowed_chat_ids(self) -> list[int]:
        """Return list of approved Telegram channel IDs."""
        return list(self.ALLOWED_CHANNELS.keys())

    @property
    def is_production(self) -> bool:
        """Return True when running in production mode."""
        return self.ENVIRONMENT.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings singleton."""
    return Settings()
