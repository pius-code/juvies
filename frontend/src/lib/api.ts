import type { CatalogResponse, VideoItem } from "@/types/video";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, "");

function resolveApiBase(): string {
  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(API_BASE_URL);
      const isLocalConfig =
        parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      const currentHost = window.location.hostname;
      if (isLocalConfig && currentHost && currentHost !== "localhost" && currentHost !== "127.0.0.1") {
        parsed.hostname = currentHost;
        return parsed.origin;
      }
    } catch {
      // fall through to API_BASE_URL
    }
  }
  return API_BASE_URL;
}

/** Resolve a backend-relative path (e.g. /api/videos/1/stream) to an absolute URL. */
export function apiUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${resolveApiBase()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Pick the best available artwork URL (TMDB poster/backdrop or local Telegram thumb). */
export function getPosterSrc(video: VideoItem): string {
  return video.poster_url || apiUrl(video.thumb_url);
}

export function getBackdropSrc(video: VideoItem): string {
  return video.backdrop_url || video.poster_url || apiUrl(video.thumb_url);
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function formatEpisodeTag(
  season?: number | null,
  episode?: number | null
): string {
  if (season == null || episode == null) return "";
  return `S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}`;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(0)} MB`;
}

export interface FetchCatalogParams {
  search?: string;
  channel?: string;
  personal?: boolean;
  kind?: "movies" | "shows";
  limit?: number;
  offset?: number;
}

export async function fetchCatalog(params: FetchCatalogParams = {}): Promise<CatalogResponse> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.channel?.trim()) qs.set("channel", params.channel.trim());
  if (params.personal !== undefined) qs.set("personal", String(params.personal));
  if (params.kind) qs.set("kind", params.kind);
  if (params.limit !== undefined) qs.set("limit", String(params.limit));
  if (params.offset !== undefined) qs.set("offset", String(params.offset));

  const query = qs.toString();
  const res = await fetch(apiUrl(`/api/videos${query ? `?${query}` : ""}`), {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch catalog (${res.status})`);
  }
  return res.json() as Promise<CatalogResponse>;
}

export async function fetchVideo(id: string | number): Promise<VideoItem> {
  const res = await fetch(apiUrl(`/api/videos/${id}`), {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Video not found (${res.status})`);
  }
  return res.json() as Promise<VideoItem>;
}
