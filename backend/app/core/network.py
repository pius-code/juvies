from fastapi import Request

from app.core.config import get_settings


def get_client_ip(request: Request) -> str:
    """Resolve client IP, trusting proxy headers only when connected via a configured proxy."""
    direct_ip = request.client.host if request.client else "unknown"
    trusted = set(get_settings().TRUSTED_PROXIES)
    if direct_ip not in trusted:
        return direct_ip

    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        hops = [part.strip() for part in forwarded.split(",") if part.strip()]
        for hop in reversed(hops):
            if hop not in trusted:
                return hop
        if hops:
            return hops[0]

    real_ip = request.headers.get("x-real-ip")
    if real_ip and real_ip.strip():
        return real_ip.strip()

    return direct_ip
