from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Any

from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Declarative base for all SQLAlchemy ORM models."""


settings = get_settings()

# Ensure local SQLite directory exists before engine initialization
if settings.DATABASE_URL.startswith("sqlite"):
    db_path = settings.DATABASE_URL.split("///")[-1]
    if db_path and db_path != ":memory:":
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    future=True,
)


@event.listens_for(engine.sync_engine, "connect")
def _set_sqlite_pragmas(dbapi_connection: Any, _connection_record: Any) -> None:
    """Enable SQLite WAL mode and bounded memory/concurrency pragmas."""
    if settings.DATABASE_URL.startswith("sqlite"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("PRAGMA synchronous=NORMAL;")
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.execute("PRAGMA busy_timeout=5000;")
        cursor.execute("PRAGMA cache_size=-16000;")
        cursor.execute("PRAGMA temp_store=MEMORY;")
        cursor.execute("PRAGMA mmap_size=67108864;")
        cursor.close()


AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def init_db() -> None:
    """Create database tables, indexes, FTS5 search index, and run one-time migrations."""
    # Import models so Base.metadata registers all tables
    from pathlib import Path as _Path
    from sqlalchemy import select as _select
    from app.models.report import ContentReport  # noqa: F401
    from app.models.video import VideoItem
    from app.services.metadata import build_series_key, parse_episode_info

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        if settings.DATABASE_URL.startswith("sqlite"):
            cols = {
                row[1]
                for row in (await conn.execute(text("PRAGMA table_info(videos)"))).fetchall()
            }
            migrations = {
                "series_key": "ALTER TABLE videos ADD COLUMN series_key VARCHAR(128)",
                "season": "ALTER TABLE videos ADD COLUMN season INTEGER",
                "episode": "ALTER TABLE videos ADD COLUMN episode INTEGER",
            }
            for col_name, ddl in migrations.items():
                if col_name not in cols:
                    await conn.execute(text(ddl))

            ddl_statements = (
                "CREATE INDEX IF NOT EXISTS ix_videos_series_key ON videos (series_key)",
                "CREATE INDEX IF NOT EXISTS ix_videos_created_id ON videos (created_at, id)",
                "CREATE INDEX IF NOT EXISTS ix_videos_personal_created_id ON videos (is_personal, created_at, id)",
                "CREATE INDEX IF NOT EXISTS ix_videos_channel_created_id ON videos (channel_label, created_at, id)",
                "CREATE INDEX IF NOT EXISTS ix_videos_series_order ON videos (series_key, season, episode, id)",
                "CREATE TABLE IF NOT EXISTS app_meta (key VARCHAR(64) PRIMARY KEY, value VARCHAR(255) NOT NULL)",
                (
                    "CREATE VIRTUAL TABLE IF NOT EXISTS videos_fts USING fts5("
                    "title, genres, content='videos', content_rowid='id', tokenize='unicode61')"
                ),
                (
                    "CREATE TRIGGER IF NOT EXISTS videos_ai AFTER INSERT ON videos BEGIN "
                    "INSERT INTO videos_fts(rowid, title, genres) VALUES (new.id, new.title, new.genres); "
                    "END"
                ),
                (
                    "CREATE TRIGGER IF NOT EXISTS videos_ad AFTER DELETE ON videos BEGIN "
                    "INSERT INTO videos_fts(videos_fts, rowid, title, genres) VALUES ('delete', old.id, old.title, old.genres); "
                    "END"
                ),
                (
                    "CREATE TRIGGER IF NOT EXISTS videos_au AFTER UPDATE OF title, genres ON videos BEGIN "
                    "INSERT INTO videos_fts(videos_fts, rowid, title, genres) VALUES ('delete', old.id, old.title, old.genres); "
                    "INSERT INTO videos_fts(rowid, title, genres) VALUES (new.id, new.title, new.genres); "
                    "END"
                ),
            )
            for stmt in ddl_statements:
                await conn.execute(text(stmt))

            fts_done = (
                await conn.execute(text("SELECT value FROM app_meta WHERE key = 'fts5_v1'"))
            ).scalar_one_or_none()
            if fts_done != "done":
                await conn.execute(text("INSERT INTO videos_fts(videos_fts) VALUES('rebuild')"))
                await conn.execute(
                    text("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('fts5_v1', 'done')")
                )

            backfill_done = (
                await conn.execute(text("SELECT value FROM app_meta WHERE key = 'series_backfill_v1'"))
            ).scalar_one_or_none()
        else:
            backfill_done = "done"

    # Run series backfill once in bounded batches so restarts never load all rows into RAM
    if backfill_done != "done":
        last_id = 0
        batch_size = 500
        async with AsyncSessionLocal() as session:
            while True:
                rows = (
                    await session.scalars(
                        _select(VideoItem)
                        .where(VideoItem.series_key.is_(None), VideoItem.id > last_id)
                        .order_by(VideoItem.id.asc())
                        .limit(batch_size)
                    )
                ).all()
                if not rows:
                    break
                updated = False
                for row in rows:
                    last_id = row.id
                    season, episode, _ = parse_episode_info(_Path(row.file_name).stem)
                    if season is not None and episode is not None:
                        row.season = season
                        row.episode = episode
                        row.series_key = build_series_key(row.title, row.tmdb_id)
                        updated = True
                if updated:
                    await session.commit()
            if settings.DATABASE_URL.startswith("sqlite"):
                await session.execute(
                    text("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('series_backfill_v1', 'done')")
                )
                await session.commit()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session for FastAPI route dependencies."""
    async with AsyncSessionLocal() as session:
        yield session
