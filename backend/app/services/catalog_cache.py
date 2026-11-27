from collections import OrderedDict
import time
from typing import Any


class BoundedTTLCache:
    """Small in-memory LRU + TTL cache to keep RAM bounded on 1-2 GB servers."""

    def __init__(self, max_entries: int = 128, ttl_seconds: int = 30) -> None:
        self._max_entries = max(1, max_entries)
        self._ttl_seconds = max(1, ttl_seconds)
        self._data: OrderedDict[str, tuple[float, Any]] = OrderedDict()

    def get(self, key: str) -> Any | None:
        entry = self._data.get(key)
        if entry is None:
            return None
        expires_at, value = entry
        if time.monotonic() >= expires_at:
            self._data.pop(key, None)
            return None
        self._data.move_to_end(key)
        return value

    def set(self, key: str, value: Any) -> None:
        expires_at = time.monotonic() + self._ttl_seconds
        self._data[key] = (expires_at, value)
        self._data.move_to_end(key)
        while len(self._data) > self._max_entries:
            self._data.popitem(last=False)

    def clear(self) -> None:
        self._data.clear()


catalog_cache = BoundedTTLCache(max_entries=128, ttl_seconds=30)
