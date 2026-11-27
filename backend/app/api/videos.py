import re
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import case, func, literal_column, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.video import VideoItem
from app.schemas.video import CatalogResponse, VideoDetailOut, VideoOut
from app.services.catalog_cache import catalog_cache
from app.services.streamer import build_video_stream_response
from app.services.thumbnails import find_existing_thumbnail_path

router = APIRouter(prefix="/api/videos", tags=["videos"])

_SEARCH_TOKEN_RE = re.compile(r"[^\W_]+", flags=re.UNICODE)


def _build_fts_query(search: str) -> str:
    """Build a safe SQLite FTS5 prefix query from user input."""
    tokens = _SEARCH_TOKEN_RE.findall(search.strip())
    if not tokens:
        return ""
    return " ".join(f'"{tok}"*' for tok in tokens[:10])


def _escape_like(value: str) -> str:
    """Escape SQL LIKE wildcards so literal % and _ match safely."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


async def _get_cached_channels(db: AsyncSession) -> list[str]:
    cached = catalog_cache.get("channels:list")
    if cached is not None:
        return cached
    channels = list(
        (
            await db.scalars(
                select(VideoItem.channel_label).distinct().order_by(VideoItem.channel_label)
            )
        ).all()
    )
    catalog_cache.set("channels:list", channels)
    return channels


@router.get("", response_model=CatalogResponse)
async def list_videos(
    search: str | None = Query(default=None, max_length=100),
    channel: str | None = Query(default=None, max_length=64),
    personal: bool | None = Query(default=None),
    kind: Literal["movies", "shows"] | None = Query(default=None),
    grouped: bool = Query(default=True),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0, le=1_000_000),
    db: AsyncSession = Depends(get_db),
) -> CatalogResponse:
    """List indexed videos with SQL-level search, filtering, grouping, and pagination."""
    clean_search = search.strip() if search else None
    clean_channel = channel.strip() if channel else None

    cache_key: str | None = None
    if not clean_search and offset <= 500:
        cache_key = f"cat:{clean_channel or ''}:{personal}:{kind}:{grouped}:{limit}:{offset}"
        cached_resp = catalog_cache.get(cache_key)
        if cached_resp is not None:
            return cached_resp

    filters = []
    if clean_search:
        fts_query = _build_fts_query(clean_search)
        if fts_query:
            fts_subq = (
                select(literal_column("rowid"))
                .select_from(text("videos_fts"))
                .where(text("videos_fts MATCH :fts_q"))
                .params(fts_q=fts_query)
            )
            filters.append(VideoItem.id.in_(fts_subq))
        else:
            escaped = f"%{_escape_like(clean_search)}%"
            filters.append(
                or_(
                    VideoItem.title.ilike(escaped, escape="\\"),
                    VideoItem.genres.ilike(escaped, escape="\\"),
                )
            )
    if clean_channel:
        filters.append(VideoItem.channel_label == clean_channel)
    if personal is not None:
        filters.append(VideoItem.is_personal == personal)
    if kind == "movies":
        filters.append(VideoItem.series_key.is_(None))
    elif kind == "shows":
        filters.append(VideoItem.series_key.is_not(None))

    if grouped:
        group_key_expr = func.coalesce(
            VideoItem.series_key,
            func.printf("v:%d", VideoItem.id),
        )
        art_id_expr = func.coalesce(
            func.max(case((VideoItem.poster_url.is_not(None), VideoItem.id), else_=None)),
            func.max(VideoItem.id),
        )
        grouped_subq = (
            select(
                group_key_expr.label("gkey"),
                art_id_expr.label("rep_id"),
                func.count(VideoItem.id).label("ep_count"),
                func.max(VideoItem.created_at).label("latest_at"),
                func.max(VideoItem.id).label("latest_id"),
            )
            .where(*filters)
            .group_by(group_key_expr)
            .subquery()
        )
        total = int((await db.scalar(select(func.count()).select_from(grouped_subq))) or 0)
        page_rows = (
            await db.execute(
                select(VideoItem, grouped_subq.c.ep_count)
                .join(grouped_subq, VideoItem.id == grouped_subq.c.rep_id)
                .order_by(grouped_subq.c.latest_at.desc(), grouped_subq.c.latest_id.desc())
                .offset(offset)
                .limit(limit)
            )
        ).all()
        paged_items = []
        for row, ep_count in page_rows:
            item = VideoOut.model_validate(row)
            item.episode_count = int(ep_count or 1)
            paged_items.append(item)
    else:
        total = int((await db.scalar(select(func.count(VideoItem.id)).where(*filters))) or 0)
        rows = (
            await db.scalars(
                select(VideoItem)
                .where(*filters)
                .order_by(VideoItem.created_at.desc(), VideoItem.id.desc())
                .offset(offset)
                .limit(limit)
            )
        ).all()
        paged_items = [VideoOut.model_validate(r) for r in rows]

    channels = await _get_cached_channels(db)
    response = CatalogResponse(items=paged_items, total=total, channels=channels)
    if cache_key is not None:
        catalog_cache.set(cache_key, response)
    return response


@router.get("/{video_id}", response_model=VideoDetailOut)
async def get_video(
    video_id: int,
    db: AsyncSession = Depends(get_db),
) -> VideoDetailOut:
    """Fetch metadata for a single video, including sorted sibling episodes if it is a series."""
    video = await db.get(VideoItem, video_id)
    if video is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video not found")

    episodes: list[VideoOut] = []
    if video.series_key:
        sibling_rows = (
            await db.scalars(
                select(VideoItem)
                .where(VideoItem.series_key == video.series_key)
                .order_by(
                    VideoItem.season.asc().nulls_last(),
                    VideoItem.episode.asc().nulls_last(),
                    VideoItem.id.asc(),
                )
            )
        ).all()
        episodes = [VideoOut.model_validate(r) for r in sibling_rows]

    detail = VideoDetailOut.model_validate(video)
    detail.episode_count = len(episodes) if episodes else 1
    detail.episodes = episodes
    return detail


@router.get("/{video_id}/thumb")
async def get_video_thumbnail(video_id: int) -> FileResponse:
    """Serve the locally cached JPEG thumbnail for personal/fallback videos."""
    thumb_path = find_existing_thumbnail_path(video_id)
    if thumb_path is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thumbnail not found")
    return FileResponse(
        thumb_path,
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@router.get("/{video_id}/stream")
async def stream_video(
    video_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    """Stream a video via HTTP 206 Partial Content directly from Telegram."""
    return await build_video_stream_response(request, db, video_id, as_attachment=False)


@router.get("/{video_id}/download")
async def download_video(
    video_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    """Download a video with Content-Disposition attachment and Range resume support."""
    return await build_video_stream_response(request, db, video_id, as_attachment=True)
