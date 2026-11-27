import asyncio
from collections import OrderedDict
import logging
import time
from typing import Any

from telethon import TelegramClient
from telethon.errors import FloodWaitError
from telethon.sessions import StringSession

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_MEDIA_CACHE_MAX = 2048
_MEDIA_CACHE_TTL_SEC = 1800  # 30 minutes


class TelegramManager:
    """Owns the MTProto TelegramClient(s), bounded media cache, and fetch concurrency."""

    def __init__(self) -> None:
        self._client: TelegramClient | None = None
        self._extra_clients: list[TelegramClient] = []
        self._rr_index = 0
        self._stream_semaphore: asyncio.Semaphore | None = None
        self._media_cache: OrderedDict[tuple[int, int], tuple[float, Any]] = OrderedDict()

    @property
    def client(self) -> TelegramClient:
        if self._client is None:
            raise RuntimeError("Telegram client has not been started")
        return self._client

    @property
    def stream_semaphore(self) -> asyncio.Semaphore:
        if self._stream_semaphore is None:
            limit = max(1, get_settings().MAX_CONCURRENT_TG_FETCHES)
            self._stream_semaphore = asyncio.Semaphore(limit)
        return self._stream_semaphore

    def pick_download_client(self) -> TelegramClient:
        """Select a TelegramClient round-robin across primary and optional extra bot workers."""
        pool = [self.client, *self._extra_clients]
        selected = pool[self._rr_index % len(pool)]
        self._rr_index = (self._rr_index + 1) % len(pool)
        return selected

    async def start(self) -> None:
        """Connect and authenticate the primary Telethon bot client (plus optional pool)."""
        if self._client is not None:
            return

        settings = get_settings()
        self._stream_semaphore = asyncio.Semaphore(max(1, settings.MAX_CONCURRENT_TG_FETCHES))

        session = StringSession(settings.TELETHON_STRING_SESSION or None)
        client = TelegramClient(
            session,
            settings.TELEGRAM_API_ID,
            settings.TELEGRAM_API_HASH,
        )
        await client.start(bot_token=settings.TELEGRAM_BOT_TOKEN)
        me = await client.get_me()
        logger.info("Telethon bot connected as @%s (id=%s)", me.username, me.id)
        self._client = client

        for idx, extra_token in enumerate(settings.TELEGRAM_EXTRA_BOT_TOKENS, start=1):
            token = extra_token.strip()
            if not token:
                continue
            extra = TelegramClient(
                StringSession(),
                settings.TELEGRAM_API_ID,
                settings.TELEGRAM_API_HASH,
            )
            await extra.start(bot_token=token)
            extra_me = await extra.get_me()
            logger.info("Telethon pool worker #%d connected as @%s", idx, extra_me.username)
            self._extra_clients.append(extra)

    async def stop(self) -> None:
        """Gracefully disconnect all Telethon clients and clear caches."""
        for extra in self._extra_clients:
            await extra.disconnect()
        self._extra_clients.clear()

        if self._client is not None:
            await self._client.disconnect()
            self._client = None
            logger.info("Telethon bot disconnected")

        self._media_cache.clear()

    def invalidate_media(self, chat_id: int, message_id: int) -> None:
        """Remove a cached Telegram media object (e.g. after FileReferenceExpiredError)."""
        self._media_cache.pop((chat_id, message_id), None)

    async def get_message_media(self, chat_id: int, message_id: int) -> Any | None:
        """Fetch a Telegram message's media object using a bounded TTL cache."""
        key = (chat_id, message_id)
        now = time.monotonic()
        cached = self._media_cache.get(key)
        if cached is not None:
            expires_at, media = cached
            if now < expires_at:
                self._media_cache.move_to_end(key)
                return media
            self._media_cache.pop(key, None)

        while True:
            try:
                message = await self.client.get_messages(chat_id, ids=message_id)
                if message is None or message.media is None:
                    return None
                self._media_cache[key] = (now + _MEDIA_CACHE_TTL_SEC, message.media)
                self._media_cache.move_to_end(key)
                while len(self._media_cache) > _MEDIA_CACHE_MAX:
                    self._media_cache.popitem(last=False)
                return message.media
            except FloodWaitError as err:
                if err.seconds > 15:
                    raise
                logger.warning("Telegram FloodWait on get_messages: sleeping %ss", err.seconds)
                await asyncio.sleep(err.seconds)


telegram_manager = TelegramManager()
