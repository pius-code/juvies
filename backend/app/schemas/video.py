from datetime import datetime
from pathlib import Path

from pydantic import BaseModel, ConfigDict, computed_field

_NON_NATIVE_EXTS = {".mkv", ".avi", ".wmv", ".flv", ".ts", ".m2ts"}
_NON_NATIVE_TOKENS = ("hevc", "h265", "h.265", "x265")


def is_web_native_video(file_name: str, mime_type: str) -> bool:
    """Return True if the video container/codec is likely natively playable in browsers."""
    lower_name = file_name.lower()
    ext = Path(lower_name).suffix
    if ext in _NON_NATIVE_EXTS:
        return False
    if any(token in lower_name for token in _NON_NATIVE_TOKENS):
        return False
    if "matroska" in mime_type.lower() or "hevc" in mime_type.lower():
        return False
    return True


class VideoOut(BaseModel):
    """Public video catalog item returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    channel_label: str
    title: str
    description: str
    file_name: str
    file_size: int
    mime_type: str
    duration: int
    width: int
    height: int
    poster_url: str | None
    backdrop_url: str | None
    tmdb_id: int | None
    genres: str
    release_year: int | None
    is_personal: bool
    series_key: str | None = None
    season: int | None = None
    episode: int | None = None
    episode_count: int = 1
    created_at: datetime

    @computed_field
    @property
    def is_web_native(self) -> bool:
        return is_web_native_video(self.file_name, self.mime_type)

    @computed_field
    @property
    def stream_url(self) -> str:
        return f"/api/videos/{self.id}/stream"

    @computed_field
    @property
    def download_url(self) -> str:
        return f"/api/videos/{self.id}/download"

    @computed_field
    @property
    def thumb_url(self) -> str:
        return f"/api/videos/{self.id}/thumb"


class VideoDetailOut(VideoOut):
    """Single video detail including sorted sibling episodes when part of a series."""

    episodes: list[VideoOut] = []


class CatalogResponse(BaseModel):
    """Paginated catalog response with available channel filter labels."""

    items: list[VideoOut]
    total: int
    channels: list[str]
