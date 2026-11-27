import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging
import re
from typing import Any

from fastapi import HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from telethon.errors import FileReferenceExpiredError, FloodWaitError

from app.core.config import get_settings
from app.core.network import get_client_ip
from app.models.video import VideoItem
from app.services.telegram import telegram_manager

logger = logging.getLogger(__name__)

# Telegram MTProto upload.getFile rules:
# 1. Chunk sizes and offsets must be multiples of 4096.
# 2. Requests must NEVER cross a 1 MB (1,048,576 byte) boundary.
# By aligning offset directly to CHUNK_SIZE (512 KB), any 512 KB chunk starts at 0 KB or 512 KB
# within a 1 MB boundary and never crosses it.
CHUNK_SIZE = 524288  # 512 KB (128 * 4096)
ALIGNMENT = CHUNK_SIZE
BATCH_CHUNKS = 4     # 2 MB per semaphore turn so slow readers cannot starve others
CHUNK_FETCH_TIMEOUT_SEC = 20.0
MAX_FLOOD_SLEEP_SEC = 15

_RANGE_RE = re.compile(r"^bytes=(\d*)-(\d*)$")
# Maps client_ip -> [asyncio.Semaphore, active_waiters_or_holders]
# Cleaned up automatically when count drops to 0 so memory stays bounded.
_ip_fetch_gates: dict[str, list[Any]] = {}


@asynccontextmanager
async def _acquire_ip_fetch_gate(client_ip: str, limit: int) -> AsyncIterator[None]:
    """Fairly queue concurrent 2 MB Telegram batch fetches per IP instead of failing with 429."""
    if limit <= 0:
        yield
        return

    entry = _ip_fetch_gates.get(client_ip)
    if entry is None:
        entry = [asyncio.Semaphore(limit), 0]
        _ip_fetch_gates[client_ip] = entry
    entry[1] += 1
    try:
        async with entry[0]:
            yield
    finally:
        entry[1] -= 1
        if entry[1] <= 0 and _ip_fetch_gates.get(client_ip) is entry:
            _ip_fetch_gates.pop(client_ip, None)


class SafeRangeStreamingResponse(StreamingResponse):
    """StreamingResponse that avoids sending a bogus EOF frame after early client abort."""

    def __init__(self, *args: Any, expected_bytes: int, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        self.expected_bytes = expected_bytes

    async def stream_response(self, send: Any) -> None:
        await send(
            {
                "type": "http.response.start",
                "status": self.status_code,
                "headers": self.raw_headers,
            }
        )
        bytes_sent = 0
        async for chunk in self.body_iterator:
            if not isinstance(chunk, bytes | memoryview):
                chunk = chunk.encode(self.charset)
            bytes_sent += len(chunk)
            await send({"type": "http.response.body", "body": chunk, "more_body": True})

        if bytes_sent == self.expected_bytes:
            await send({"type": "http.response.body", "body": b"", "more_body": False})


def parse_range_header(range_header: str | None, file_size: int) -> tuple[int, int]:
    """Parse an HTTP Range header and return inclusive (start, end) byte bounds.

    Raises HTTP 416 on malformed or out-of-bounds ranges.
    """
    if file_size <= 0:
        raise HTTPException(
            status_code=status.HTTP_416_RANGE_NOT_SATISFIABLE,
            headers={"Content-Range": f"bytes */{file_size}"},
        )

    if not range_header:
        return 0, file_size - 1

    match = _RANGE_RE.match(range_header.strip())
    if not match:
        raise HTTPException(
            status_code=status.HTTP_416_RANGE_NOT_SATISFIABLE,
            headers={"Content-Range": f"bytes */{file_size}"},
        )

    start_str, end_str = match.groups()
    if not start_str and not end_str:
        raise HTTPException(
            status_code=status.HTTP_416_RANGE_NOT_SATISFIABLE,
            headers={"Content-Range": f"bytes */{file_size}"},
        )

    if not start_str:
        suffix_len = int(end_str)
        if suffix_len <= 0:
            raise HTTPException(
                status_code=status.HTTP_416_RANGE_NOT_SATISFIABLE,
                headers={"Content-Range": f"bytes */{file_size}"},
            )
        start = max(0, file_size - suffix_len)
        end = file_size - 1
        return start, end

    start = int(start_str)
    end = int(end_str) if end_str else file_size - 1
    end = min(end, file_size - 1)

    if start >= file_size or start > end:
        raise HTTPException(
            status_code=status.HTTP_416_RANGE_NOT_SATISFIABLE,
            headers={"Content-Range": f"bytes */{file_size}"},
        )

    return start, end


def sanitize_filename(filename: str) -> str:
    """Strip characters that could cause HTTP header injection in Content-Disposition."""
    cleaned = "".join(
        ch for ch in filename
        if ch not in {'\r', '\n', '"', '/', '\\'} and 32 <= ord(ch) != 127
    ).strip()
    return cleaned or "video.mp4"


async def iter_telegram_chunks(
    chat_id: int,
    message_id: int,
    initial_media: Any,
    start: int,
    end: int,
    request: Request,
    client_ip: str,
    per_ip_fetch_limit: int,
) -> AsyncIterator[bytes]:
    """Stream exact byte range [start, end] in bounded batches with fair per-IP backpressure."""
    bytes_remaining = end - start + 1
    stream_pos = start
    media = initial_media
    refreshed_ref = False
    semaphore = telegram_manager.stream_semaphore

    while bytes_remaining > 0:
        if await request.is_disconnected():
            return

        aligned_offset = (stream_pos // ALIGNMENT) * ALIGNMENT
        skip_bytes = stream_pos - aligned_offset
        chunks_needed = min(
            BATCH_CHUNKS,
            max(1, (bytes_remaining + skip_bytes + CHUNK_SIZE - 1) // CHUNK_SIZE),
        )
        dl_client = telegram_manager.pick_download_client()

        flood_wait_sec = 0
        refresh_media = False
        reached_eof = False
        batch_chunks: list[bytes] = []

        async with _acquire_ip_fetch_gate(client_ip, per_ip_fetch_limit), semaphore:
            if await request.is_disconnected():
                return
            # Do not pass limit=chunks_needed here because Telethon requires offset % limit == 0
            # to stay in _DirectDownloadIter mode. We limit by batch_received in the loop below.
            dl_iter = dl_client.iter_download(
                media,
                offset=aligned_offset,
                chunk_size=CHUNK_SIZE,
                request_size=CHUNK_SIZE,
            )
            try:
                batch_received = 0
                while bytes_remaining > 0 and batch_received < chunks_needed:
                    if await request.is_disconnected():
                        return

                    try:
                        chunk = await asyncio.wait_for(
                            dl_iter.__anext__(),
                            timeout=CHUNK_FETCH_TIMEOUT_SEC,
                        )
                    except StopAsyncIteration:
                        reached_eof = True
                        break
                    except asyncio.TimeoutError:
                        logger.warning("Timed out fetching Telegram chunk for video msg=%s", message_id)
                        return

                    batch_received += 1
                    if skip_bytes > 0:
                        if len(chunk) <= skip_bytes:
                            skip_bytes -= len(chunk)
                            continue
                        chunk = chunk[skip_bytes:]
                        skip_bytes = 0

                    if len(chunk) > bytes_remaining:
                        chunk = chunk[:bytes_remaining]

                    if chunk:
                        batch_chunks.append(chunk)
                        bytes_remaining -= len(chunk)
                        stream_pos += len(chunk)

            except FloodWaitError as err:
                flood_wait_sec = err.seconds
            except FileReferenceExpiredError:
                if refreshed_ref:
                    raise
                refreshed_ref = True
                refresh_media = True
            finally:
                close_fn = getattr(dl_iter, "close", None) or getattr(dl_iter, "aclose", None)
                if close_fn is not None:
                    try:
                        res = close_fn()
                        if asyncio.iscoroutine(res):
                            await res
                    except Exception:
                        pass

        for out_chunk in batch_chunks:
            if await request.is_disconnected():
                return
            yield out_chunk

        if flood_wait_sec > 0:
            if flood_wait_sec > MAX_FLOOD_SLEEP_SEC:
                logger.warning("Telegram FloodWait (%ss) exceeded cap; closing stream", flood_wait_sec)
                return
            logger.warning("Telegram FloodWait during stream: sleeping %ss", flood_wait_sec)
            await asyncio.sleep(flood_wait_sec)
            continue

        if refresh_media:
            telegram_manager.invalidate_media(chat_id, message_id)
            media = await telegram_manager.get_message_media(chat_id, message_id)
            if media is None:
                return
            continue

        if reached_eof:
            break


async def build_video_stream_response(
    request: Request,
    db: AsyncSession,
    video_id: int,
    *,
    as_attachment: bool = False,
) -> StreamingResponse:
    """Build a 206 Partial Content StreamingResponse with fair per-IP fetch queueing."""
    settings = get_settings()
    client_ip = get_client_ip(request)

    video = await db.get(VideoItem, video_id)
    if video is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video not found")

    try:
        media = await telegram_manager.get_message_media(video.chat_id, video.message_id)
    except FloodWaitError as err:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Upstream media service is temporarily busy.",
            headers={"Retry-After": str(err.seconds)},
        ) from err

    if media is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Video media no longer available on Telegram",
        )

    start, end = parse_range_header(request.headers.get("range"), video.file_size)
    bytes_to_send = end - start + 1

    headers = {
        "Accept-Ranges": "bytes",
        "Content-Range": f"bytes {start}-{end}/{video.file_size}",
        "Content-Length": str(bytes_to_send),
    }
    if as_attachment:
        safe_name = sanitize_filename(video.file_name)
        headers["Content-Disposition"] = f'attachment; filename="{safe_name}"'

    return SafeRangeStreamingResponse(
        iter_telegram_chunks(
            video.chat_id,
            video.message_id,
            media,
            start,
            end,
            request,
            client_ip,
            settings.MAX_STREAMS_PER_IP,
        ),
        expected_bytes=bytes_to_send,
        status_code=status.HTTP_206_PARTIAL_CONTENT,
        media_type=video.mime_type or "video/mp4",
        headers=headers,
    )
