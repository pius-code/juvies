from collections import OrderedDict
import logging
import secrets
import time
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.network import get_client_ip
from app.models.report import ContentReport
from app.services.takedown import perform_takedown
from app.services.telegram import telegram_manager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["legal"])

# Bounded in-memory sliding window: max 5 reports per IP per hour
_REPORT_RATE_WINDOW_SEC = 3600
_REPORT_RATE_LIMIT = 5
_MAX_TRACKED_IPS = 10_000
_report_submissions: OrderedDict[str, list[float]] = OrderedDict()

ReportReason = Literal[
    "Copyright Infringement (DMCA)",
    "Unauthorized Personal Media",
    "Broken or Incorrect Metadata",
    "Other",
]


class ReportCreateIn(BaseModel):
    video_id_or_url: str = Field(min_length=1, max_length=512)
    reason: ReportReason
    reporter_email: str = Field(min_length=3, max_length=255, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    details: str = Field(default="", max_length=4000)


class ReportCreateOut(BaseModel):
    id: int
    status: str


def _enforce_report_rate_limit(ip: str) -> None:
    now = time.monotonic()
    existing = _report_submissions.get(ip, [])
    recent = [ts for ts in existing if now - ts < _REPORT_RATE_WINDOW_SEC]
    if len(recent) >= _REPORT_RATE_LIMIT:
        _report_submissions[ip] = recent
        _report_submissions.move_to_end(ip)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Maximum 5 reports per hour.",
        )
    recent.append(now)
    _report_submissions[ip] = recent
    _report_submissions.move_to_end(ip)
    while len(_report_submissions) > _MAX_TRACKED_IPS:
        _report_submissions.popitem(last=False)


@router.get("/api/config/legal")
async def get_legal_config() -> dict[str, str]:
    """Return public legal contact email configured on the server."""
    settings = get_settings()
    return {"admin_contact_email": settings.ADMIN_CONTACT_EMAIL}


@router.post("/api/reports", response_model=ReportCreateOut, status_code=status.HTTP_201_CREATED)
async def create_report(
    payload: ReportCreateIn,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ReportCreateOut:
    """Store a public content/DMCA report and notify ADMIN_TELEGRAM_ID."""
    ip = get_client_ip(request)
    _enforce_report_rate_limit(ip)

    report = ContentReport(
        video_id_or_url=payload.video_id_or_url.strip(),
        reason=payload.reason,
        reporter_email=str(payload.reporter_email).strip(),
        details=payload.details.strip(),
        reporter_ip=ip[:64],
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)

    settings = get_settings()
    if settings.ADMIN_TELEGRAM_ID is not None:
        alert_text = (
            f"New Content / DMCA Report (#{report.id})\n"
            f"Target: {report.video_id_or_url}\n"
            f"Reason: {report.reason}\n"
            f"Reporter: {report.reporter_email}\n"
            f"Details: {report.details or 'None provided'}\n\n"
            f"Run /takedown {report.video_id_or_url} (with numeric video_id) to remove."
        )
        try:
            await telegram_manager.client.send_message(
                settings.ADMIN_TELEGRAM_ID,
                alert_text,
                parse_mode=None,
            )
        except Exception as exc:
            logger.warning("Failed to send report alert to ADMIN_TELEGRAM_ID: %s", exc)

    return ReportCreateOut(id=report.id, status="submitted")


@router.delete("/api/admin/videos/{video_id}")
async def admin_takedown_video(
    video_id: int,
    authorization: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, object]:
    """Immediately delete a video from DB, disk thumbnail cache, and Telegram storage."""
    settings = get_settings()
    if not settings.ADMIN_API_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin API takedown is disabled (ADMIN_API_TOKEN not configured).",
        )

    token = ""
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()

    if not token or not secrets.compare_digest(token, settings.ADMIN_API_TOKEN):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials.",
        )

    removed = await perform_takedown(video_id, db)
    if removed is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video not found")

    return {"status": "removed", "video_id": video_id}
