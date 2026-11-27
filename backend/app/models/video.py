from datetime import datetime, timezone

from sqlalchemy import BigInteger, Boolean, DateTime, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class VideoItem(Base):
    """Indexed Telegram video entry with TMDB or personal fallback metadata."""

    __tablename__ = "videos"
    __table_args__ = (
        UniqueConstraint("chat_id", "message_id", name="uq_video_chat_message"),
        Index("ix_videos_created_id", "created_at", "id"),
        Index("ix_videos_personal_created_id", "is_personal", "created_at", "id"),
        Index("ix_videos_channel_created_id", "channel_label", "created_at", "id"),
        Index("ix_videos_series_order", "series_key", "season", "episode", "id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    chat_id: Mapped[int] = mapped_column(BigInteger, nullable=False, index=True)
    channel_label: Mapped[str] = mapped_column(String(64), nullable=False, default="Direct")
    message_id: Mapped[int] = mapped_column(BigInteger, nullable=False)

    # Display metadata
    title: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # File & stream metadata
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_size: Mapped[int] = mapped_column(BigInteger, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False, default="video/mp4")
    duration: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    width: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    height: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # TMDB / Personal artwork
    poster_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    backdrop_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    tmdb_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    genres: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    release_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_personal: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    series_key: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    season: Mapped[int | None] = mapped_column(Integer, nullable=True)
    episode: Mapped[int | None] = mapped_column(Integer, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
