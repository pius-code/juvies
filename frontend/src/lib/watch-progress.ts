export interface WatchProgressEntry {
  videoId: number;
  currentTime: number;
  duration: number;
  updatedAt: number;
}

const STORAGE_KEY = "juvies:watch-progress:v1";
const MAX_ENTRIES = 24;

function safeRead(): Record<string, WatchProgressEntry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, WatchProgressEntry>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getVideoProgress(videoId: number): WatchProgressEntry | null {
  const map = safeRead();
  return map[String(videoId)] ?? null;
}

export function getAllWatchProgress(): WatchProgressEntry[] {
  const map = safeRead();
  return Object.values(map)
    .filter((entry) => entry.duration > 0 && entry.currentTime >= 5 && entry.currentTime / entry.duration < 0.95)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveVideoProgress(videoId: number, currentTime: number, duration: number): void {
  if (typeof window === "undefined" || !duration || duration <= 0) return;
  try {
    const map = safeRead();
    if (currentTime / duration >= 0.95) {
      delete map[String(videoId)];
    } else {
      map[String(videoId)] = {
        videoId,
        currentTime,
        duration,
        updatedAt: Date.now(),
      };
    }

    const entries = Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_ENTRIES);
    const trimmed: Record<string, WatchProgressEntry> = {};
    for (const item of entries) {
      trimmed[String(item.videoId)] = item;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}
