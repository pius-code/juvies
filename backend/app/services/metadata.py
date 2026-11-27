from dataclasses import dataclass
import logging
from pathlib import Path
import re

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

TMDB_SEARCH_URL = "https://api.themoviedb.org/3/search/multi"
TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p"

# Standard TMDB movie & TV genre IDs to avoid extra API round-trips
TMDB_GENRES: dict[int, str] = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Sci-Fi",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western",
    10759: "Action & Adventure",
    10762: "Kids",
    10763: "News",
    10764: "Reality",
    10765: "Sci-Fi & Fantasy",
    10766: "Soap",
    10767: "Talk",
    10768: "War & Politics",
}

_YEAR_RE = re.compile(r"\b(19\d{2}|20\d{2})\b")
_CAPTION_LABEL_RE = re.compile(
    r"^\s*(?:file\s*name|filename|file|title|name|movie|series|show)\s*[:\-]\s*",
    re.IGNORECASE,
)
_META_LINE_RE = re.compile(
    r"^\s*(?:duration|length|runtime|size|file\s*size|quality|resolution|codec|audio|language|subtitles?|format|uploader|source)\s*[:\-]\s*",
    re.IGNORECASE,
)
_VIDEO_EXT_RE = re.compile(r"\.(?:mkv|mp4|avi|mov|webm|m4v|ts|flv)$", re.IGNORECASE)
_EPISODE_PATTERNS = (
    # S01E02, S1E2, S01.E02, S01 E02
    re.compile(r"\bS(\d{1,2})[._\s-]*E(\d{1,3})\b", re.IGNORECASE),
    # 1x02
    re.compile(r"\b(\d{1,2})x(\d{1,3})\b", re.IGNORECASE),
    # Season 1 Episode 2
    re.compile(r"\bSeason\s*(\d{1,2})\s*Episode\s*(\d{1,3})\b", re.IGNORECASE),
)
_EP_ONLY_RE = re.compile(r"\b(?:Ep(?:isode)?\.?\s*|E)(\d{1,3})\b", re.IGNORECASE)
_JUNK_RE = re.compile(
    r"\b(?:2160p|1080p|720p|480p|4k|uhd|hdr|web-?dl|webrip|bluray|bdrip|brrip|hdtv|"
    r"dvdrip|remux|x264|x265|h\.?264|h\.?265|hevc|avc|aac|ac3|dts|atmos|10bit|"
    r"proper|repack|extended|uncut|dual[._\s]?audio)\b",
    re.IGNORECASE,
)


@dataclass(slots=True)
class ResolvedMetadata:
    """Normalized metadata produced by either TMDB lookup or personal fallback."""

    title: str
    description: str
    poster_url: str | None = None
    backdrop_url: str | None = None
    tmdb_id: int | None = None
    genres: str = ""
    release_year: int | None = None
    is_personal: bool = False
    series_key: str | None = None
    season: int | None = None
    episode: int | None = None


def parse_episode_info(text: str) -> tuple[int | None, int | None, str]:
    """Extract (season, episode, prefix_title) from a caption or filename."""
    cleaned = re.sub(r"[._]+", " ", text.replace("#personal", "")).strip()

    for pattern in _EPISODE_PATTERNS:
        match = pattern.search(cleaned)
        if match:
            prefix = cleaned[: match.start()].strip()
            return int(match.group(1)), int(match.group(2)), prefix

    ep_match = _EP_ONLY_RE.search(cleaned)
    if ep_match:
        prefix = cleaned[: ep_match.start()].strip()
        return 1, int(ep_match.group(1)), prefix

    return None, None, cleaned


def _strip_caption_label(text: str) -> str:
    """Remove leading bot/forward labels like 'Filename:' or 'Title:'."""
    prev = None
    cleaned = text.strip()
    while cleaned != prev:
        prev = cleaned
        cleaned = _CAPTION_LABEL_RE.sub("", cleaned).strip()
    return cleaned


def _clean_title_tokens(raw_text: str) -> tuple[str, int | None]:
    """Strip release junk, brackets, dots/underscores, and extract release year."""
    text = _VIDEO_EXT_RE.sub("", _strip_caption_label(raw_text))
    text = re.sub(r"\[[^\]]*\]", " ", text)
    text = re.sub(r"[._]+", " ", text)

    year_match = _YEAR_RE.search(text)
    year = int(year_match.group(1)) if year_match else None
    if year_match:
        text = text[: year_match.start()] + " " + text[year_match.end() :]

    text = re.sub(r"\(\s*\)", " ", text)
    junk_match = _JUNK_RE.search(text)
    if junk_match:
        text = text[: junk_match.start()]

    cleaned = re.sub(r"\s+", " ", text).strip(" -_()")
    return cleaned or raw_text.strip(), year


def build_series_key(title: str, tmdb_id: int | None) -> str:
    """Build a stable grouping key for series episodes."""
    if tmdb_id is not None:
        return f"tmdb:{tmdb_id}"
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "series"
    return f"personal:{slug[:100]}"


def _pick_tmdb_match(
    results: list[dict],
    year: int | None,
    prefer_tv: bool,
) -> dict | None:
    """Select the best movie or TV match from TMDB search results."""
    candidates = [r for r in results if r.get("media_type") in ("movie", "tv")]
    if not candidates:
        return None

    if prefer_tv:
        tv_only = [r for r in candidates if r.get("media_type") == "tv"]
        if tv_only:
            candidates = tv_only

    if year is not None:
        for item in candidates:
            date_str = item.get("release_date") or item.get("first_air_date") or ""
            if date_str.startswith(str(year)):
                return item
    return candidates[0]


async def fetch_tmdb_metadata(
    query: str,
    year: int | None,
    *,
    prefer_tv: bool = False,
) -> ResolvedMetadata | None:
    """Query TMDB /3/search/multi and map the top movie/TV result."""
    settings = get_settings()
    if not settings.TMDB_API_KEY or not query:
        return None

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                TMDB_SEARCH_URL,
                params={
                    "api_key": settings.TMDB_API_KEY,
                    "query": query,
                    "include_adult": "false",
                },
            )
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPError as exc:
        logger.warning("TMDB lookup failed for %r: %s", query, exc)
        return None

    match = _pick_tmdb_match(data.get("results", []), year, prefer_tv)
    if not match:
        return None

    title = match.get("title") or match.get("name") or query
    date_str = match.get("release_date") or match.get("first_air_date") or ""
    release_year = int(date_str[:4]) if len(date_str) >= 4 and date_str[:4].isdigit() else year
    genre_names = [TMDB_GENRES[gid] for gid in match.get("genre_ids", []) if gid in TMDB_GENRES]

    poster_path = match.get("poster_path")
    backdrop_path = match.get("backdrop_path")
    is_tv = match.get("media_type") == "tv" or prefer_tv

    return ResolvedMetadata(
        title=title[:255],
        description=match.get("overview") or "",
        poster_url=f"{TMDB_IMAGE_BASE}/w500{poster_path}" if poster_path else None,
        backdrop_url=f"{TMDB_IMAGE_BASE}/w1280{backdrop_path}" if backdrop_path else None,
        tmdb_id=match.get("id"),
        genres=", ".join(genre_names),
        release_year=release_year,
        is_personal=False,
        series_key=build_series_key(title, match.get("id")) if is_tv else None,
    )


async def resolve_video_metadata(caption: str, file_name: str) -> ResolvedMetadata:
    """Resolve video metadata using TMDB first, falling back to cleaned caption/filename."""
    raw_caption = caption or ""
    is_forced_personal = "#personal" in raw_caption.lower()
    cleaned_caption = re.sub(r"#personal", "", raw_caption, flags=re.IGNORECASE)
    raw_lines = [line.strip() for line in cleaned_caption.splitlines() if line.strip()]

    stem = Path(file_name).stem
    first_candidate = _strip_caption_label(raw_lines[0]) if raw_lines else ""
    if not first_candidate or _META_LINE_RE.match(raw_lines[0] if raw_lines else ""):
        first_line = stem
    else:
        first_line = _VIDEO_EXT_RE.sub("", first_candidate).strip() or stem

    desc_lines = [
        line for line in raw_lines[1:]
        if not _META_LINE_RE.match(line)
    ]
    rest_lines = "\n".join(desc_lines)

    # Detect episode markers from caption first, then filename
    season, episode, title_prefix = parse_episode_info(first_line)
    if season is None:
        fn_season, fn_episode, fn_prefix = parse_episode_info(stem)
        if fn_season is not None:
            season, episode = fn_season, fn_episode
            if not title_prefix or title_prefix == first_line:
                title_prefix = fn_prefix or first_line

    is_series = season is not None and episode is not None
    query_source = title_prefix if is_series and title_prefix else first_line
    query, year = _clean_title_tokens(query_source)

    if not is_forced_personal:
        tmdb_meta = await fetch_tmdb_metadata(query, year, prefer_tv=is_series)
        if tmdb_meta is None and raw_lines:
            stem_source = parse_episode_info(stem)[2] if is_series else stem
            stem_query, stem_year = _clean_title_tokens(stem_source or stem)
            if stem_query and stem_query.lower() != query.lower():
                tmdb_meta = await fetch_tmdb_metadata(
                    stem_query,
                    stem_year or year,
                    prefer_tv=is_series,
                )
        if tmdb_meta is not None:
            if is_series:
                tmdb_meta.season = season
                tmdb_meta.episode = episode
                if not tmdb_meta.series_key:
                    tmdb_meta.series_key = build_series_key(tmdb_meta.title, tmdb_meta.tmdb_id)
            return tmdb_meta

    clean_title = (query or first_line or stem).title() if is_series else (query or first_line or stem)

    return ResolvedMetadata(
        title=clean_title[:255],
        description=rest_lines,
        is_personal=is_forced_personal,
        series_key=build_series_key(clean_title, None) if is_series else None,
        season=season,
        episode=episode,
    )
