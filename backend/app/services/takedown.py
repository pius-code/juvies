import logging

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.video import VideoItem
from app.services.catalog_cache import catalog_cache
from app.services.telegram import telegram_manager
from app.services.thumbnails import delete_thumbnail_files

logger = logging.getLogger(__name__)


async def perform_takedown(video_id: int, db: AsyncSession) -> VideoItem | None:
    """Delete a video from the DB, remove its cached thumbnail, and delete the Telegram message."""
    video = await db.get(VideoItem, video_id)
    if video is None:
        return None

    chat_id = video.chat_id
    message_id = video.message_id

    await db.delete(video)
    await db.commit()

    catalog_cache.clear()
    telegram_manager.invalidate_media(chat_id, message_id)

    try:
        delete_thumbnail_files(video_id)
    except OSError as exc:
        logger.warning("Failed to delete thumbnail for video %s: %s", video_id, exc)

    try:
        await telegram_manager.client.delete_messages(chat_id, [message_id])
    except Exception as exc:
        logger.warning(
            "Failed to delete Telegram message chat_id=%s message_id=%s: %s",
            chat_id,
            message_id,
            exc,
        )

    logger.info("Takedown completed for video id=%s (chat_id=%s, message_id=%s)", video_id, chat_id, message_id)
    return video
