from pathlib import Path

from app.core.config import get_settings

SHARD_BUCKET_SIZE = 10_000


def get_sharded_thumbnail_path(video_id: int) -> Path:
    """Return the sharded disk path for a video's cached thumbnail."""
    base = get_settings().THUMBNAILS_DIR
    return base / str(video_id // SHARD_BUCKET_SIZE) / f"{video_id}.jpg"


def find_existing_thumbnail_path(video_id: int) -> Path | None:
    """Locate a thumbnail in the sharded layout first, then the legacy flat directory."""
    sharded = get_sharded_thumbnail_path(video_id)
    if sharded.is_file():
        return sharded
    legacy = get_settings().THUMBNAILS_DIR / f"{video_id}.jpg"
    if legacy.is_file():
        return legacy
    return None


def delete_thumbnail_files(video_id: int) -> None:
    """Remove any cached thumbnail for video_id from both sharded and legacy paths."""
    for candidate in (
        get_sharded_thumbnail_path(video_id),
        get_settings().THUMBNAILS_DIR / f"{video_id}.jpg",
    ):
        if candidate.is_file():
            candidate.unlink()
