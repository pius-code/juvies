import logging
from typing import Any

from sqlalchemy import select
from telethon import TelegramClient, events
from telethon.tl.types import DocumentAttributeFilename, DocumentAttributeVideo

from app.core.config import get_settings
from app.core.database import AsyncSessionLocal
from app.models.video import VideoItem
from app.services.catalog_cache import catalog_cache
from app.services.metadata import resolve_video_metadata
from app.services.takedown import perform_takedown
from app.services.thumbnails import get_sharded_thumbnail_path

logger = logging.getLogger(__name__)


def _extract_video_attributes(message: Any) -> dict[str, Any] | None:
    """Extract file and media attributes from a Telegram video/document message."""
    doc = message.video or message.document
    if doc is None:
        return None

    mime_type = getattr(doc, "mime_type", None) or ""
    if not message.video and not mime_type.startswith("video/"):
        return None

    file_name = f"video_{message.id}.mp4"
    duration = 0
    width = 0
    height = 0

    for attr in getattr(doc, "attributes", []) or []:
        if isinstance(attr, DocumentAttributeFilename) and attr.file_name:
            file_name = attr.file_name
        elif isinstance(attr, DocumentAttributeVideo):
            duration = int(getattr(attr, "duration", 0) or 0)
            width = int(getattr(attr, "w", 0) or 0)
            height = int(getattr(attr, "h", 0) or 0)

    return {
        "file_name": file_name[:255],
        "file_size": int(getattr(doc, "size", 0) or 0),
        "mime_type": (mime_type or "video/mp4")[:100],
        "duration": duration,
        "width": width,
        "height": height,
    }


def _authorize_event(event: events.NewMessage.Event) -> tuple[bool, str]:
    """Enforce ALLOWED_CHANNELS and ALLOWED_UPLOADER_IDS allowlists."""
    settings = get_settings()

    if event.chat_id in settings.ALLOWED_CHANNELS:
        return True, settings.ALLOWED_CHANNELS[event.chat_id]

    if event.is_private and event.sender_id in settings.ALLOWED_UPLOADER_IDS:
        return True, "Direct"

    return False, ""


async def _cache_thumbnail(client: TelegramClient, message: Any, video_id: int) -> None:
    """Download Telegram's small built-in JPEG thumbnail (<30 KB) into sharded folders."""
    thumb_path = get_sharded_thumbnail_path(video_id)
    thumb_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        saved = await client.download_media(message, file=str(thumb_path), thumb=-1)
        if not saved:
            logger.debug("No built-in thumbnail available for video %s", video_id)
    except Exception as exc:
        logger.warning("Failed to cache thumbnail for video %s: %s", video_id, exc)


async def index_telegram_message(client: TelegramClient, event: events.NewMessage.Event) -> None:
    """Validate, resolve metadata, and persist a newly received Telegram video message."""
    allowed, channel_label = _authorize_event(event)
    if not allowed:
        return

    attrs = _extract_video_attributes(event.message)
    if attrs is None or attrs["file_size"] <= 0:
        return

    chat_id = int(event.chat_id)
    message_id = int(event.message.id)

    async with AsyncSessionLocal() as db:
        existing = await db.scalar(
            select(VideoItem.id).where(
                VideoItem.chat_id == chat_id,
                VideoItem.message_id == message_id,
            )
        )
        if existing is not None:
            return

        meta = await resolve_video_metadata(event.message.message or "", attrs["file_name"])

        video = VideoItem(
            chat_id=chat_id,
            channel_label=channel_label[:64],
            message_id=message_id,
            title=meta.title,
            description=meta.description,
            file_name=attrs["file_name"],
            file_size=attrs["file_size"],
            mime_type=attrs["mime_type"],
            duration=attrs["duration"],
            width=attrs["width"],
            height=attrs["height"],
            poster_url=meta.poster_url,
            backdrop_url=meta.backdrop_url,
            tmdb_id=meta.tmdb_id,
            genres=meta.genres,
            release_year=meta.release_year,
            is_personal=meta.is_personal,
            series_key=meta.series_key,
            season=meta.season,
            episode=meta.episode,
        )
        db.add(video)
        await db.commit()
        await db.refresh(video)

    catalog_cache.clear()

    if video.is_personal or not video.poster_url:
        await _cache_thumbnail(client, event.message, video.id)

    logger.info("Indexed video id=%s title=%r (personal=%s)", video.id, video.title, video.is_personal)

    if event.is_private:
        ep_tag = (
            f" S{video.season:02d}E{video.episode:02d}"
            if video.season is not None and video.episode is not None
            else ""
        )
        try:
            await event.reply(f"Indexed: **{video.title}**{ep_tag} (id: `{video.id}`)")
        except Exception as exc:
            logger.debug("Could not send DM confirmation for video %s: %s", video.id, exc)


def register_indexer(client: TelegramClient) -> None:
    """Attach the NewMessage auto-indexer and admin /takedown handlers to the Telethon client."""

    @client.on(events.NewMessage(pattern=r"^/takedown\s+(\d+)\s*$"))
    async def _on_takedown(event: events.NewMessage.Event) -> None:
        settings = get_settings()
        if (
            not event.is_private
            or settings.ADMIN_TELEGRAM_ID is None
            or event.sender_id != settings.ADMIN_TELEGRAM_ID
        ):
            return

        video_id = int(event.pattern_match.group(1))
        async with AsyncSessionLocal() as db:
            removed = await perform_takedown(video_id, db)

        if removed is None:
            await event.reply(f"Video `{video_id}` not found.")
        else:
            await event.reply(
                f"Takedown complete for `{video_id}` (**{removed.title}**). "
                "Removed from database, thumbnail cache, and Telegram channel."
            )

    @client.on(events.NewMessage())
    async def _on_new_message(event: events.NewMessage.Event) -> None:
        if event.message and isinstance(event.message.message, str) and event.message.message.startswith("/takedown"):
            return
        await index_telegram_message(client, event)
