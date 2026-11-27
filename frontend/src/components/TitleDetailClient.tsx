"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Download, Film, Info, Loader2, Play } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EpisodeList } from "@/components/EpisodeList";
import { Footer } from "@/components/Footer";
import { DetailSkeleton } from "@/components/Skeletons";
import {
  apiUrl,
  fetchVideo,
  formatDuration,
  formatEpisodeTag,
  formatFileSize,
  getBackdropSrc,
  getPosterSrc,
} from "@/lib/api";
import { getVideoProgress } from "@/lib/watch-progress";
import type { VideoItem } from "@/types/video";

interface TitleDetailClientProps {
  videoId: string;
}

export function TitleDetailClient({ videoId }: TitleDetailClientProps) {
  const [video, setVideo] = useState<VideoItem | null>(null);
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [hasResume, setHasResume] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const loading = resolvedId !== videoId;

  useEffect(() => {
    let cancelled = false;

    fetchVideo(videoId)
      .then((item) => {
        if (cancelled) return;
        setVideo(item);
        setBackdropFailed(false);
        setPosterFailed(false);
        const saved = getVideoProgress(item.id);
        setHasResume(Boolean(saved && saved.currentTime >= 5));
        setError(null);
        setResolvedId(videoId);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load title");
          setResolvedId(videoId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [videoId]);

  const episodes = video?.episodes ?? [];
  const primaryEpisode = episodes[0] ?? video;
  const primaryEpTag = primaryEpisode
    ? formatEpisodeTag(primaryEpisode.season, primaryEpisode.episode)
    : "";

  return (
    <AppShell
      category={video?.series_key ? "shows" : video ? "movies" : "all"}
    >
      {loading ? (
        <DetailSkeleton />
      ) : error || !video ? (
        <main
          id="main-content"
          aria-live="polite"
          className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center"
        >
          <div className="w-full space-y-4 rounded-2xl border border-black/[0.06] bg-white p-8 shadow-[0_12px_36px_rgba(22,19,26,0.08)]">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F44708]/10 text-[#F44708]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-semibold text-[#16131A]">Title unavailable</h1>
              <p className="text-sm text-[#5E5A66]">{error ?? "Video not found"}</p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-[#F44708] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
          </div>
        </main>
      ) : (
        <main id="main-content" className="flex-1 space-y-12 pt-5 pb-16">
          {/* Cinematic Backdrop & Title Details */}
          <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="mb-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-medium text-[#B9ACB4] transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to catalog
              </Link>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-black/[0.08] bg-[#16131A] shadow-[0_12px_36px_rgba(22,19,26,0.12)]">
              {/* Backdrop */}
              <div className="absolute inset-0">
                {!backdropFailed ? (
                  <Image
                    src={getBackdropSrc(video)}
                    alt=""
                    fill
                    priority
                    sizes="(max-width: 1320px) 100vw, 1320px"
                    onError={() => setBackdropFailed(true)}
                    className="object-cover object-[70%_25%] opacity-50"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#2C2330] to-[#16131A]" />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#16131A] via-[#16131A]/80 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#16131A] via-[#16131A]/35 to-transparent"
                />
              </div>

              {/* Foreground Content */}
              <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-9 md:flex-row md:items-end md:gap-8 lg:p-10">
                {/* 2:3 Poster */}
                <div className="relative aspect-[2/3] w-32 shrink-0 overflow-hidden rounded-xl border border-white/[0.12] bg-[#221B24] shadow-[0_12px_32px_rgba(0,0,0,0.5)] sm:w-40 lg:w-44">
                  {!posterFailed ? (
                    <Image
                      src={getPosterSrc(video)}
                      alt={video.title}
                      fill
                      priority
                      sizes="(max-width: 640px) 128px, 176px"
                      onError={() => setPosterFailed(true)}
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#221B24]">
                      <Film className="h-8 w-8 text-[#B9ACB4]" aria-hidden="true" />
                    </div>
                  )}
                </div>

                {/* Metadata & Actions */}
                <div className="flex-1 space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#B9ACB4]">
                    {video.release_year && <span className="text-[#FAA613]">{video.release_year}</span>}
                    {formatDuration(video.duration) && (
                      <span>{video.release_year ? `· ${formatDuration(video.duration)}` : formatDuration(video.duration)}</span>
                    )}
                    {video.genres && <span>· {video.genres}</span>}
                    <span className="tabular-nums">· {formatFileSize(video.file_size)}</span>
                  </div>

                  <h1 className="font-display text-balance text-2xl font-bold leading-tight tracking-tight text-[#F0EEF2] sm:text-4xl">
                    {video.title}
                  </h1>

                  {video.description && (
                    <p className="max-w-2xl whitespace-pre-line text-sm leading-relaxed text-[#D2CBD0] sm:text-[15px]">
                      {video.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={`/watch/${primaryEpisode?.id ?? video.id}`}
                      className="inline-flex items-center gap-2 rounded-full bg-[#F44708] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(244,71,8,0.35)] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      {hasResume
                        ? "Resume Watching"
                        : primaryEpTag
                          ? `Watch ${primaryEpTag}`
                          : "Watch Now"}
                    </Link>

                    <a
                      href={apiUrl((primaryEpisode ?? video).download_url)}
                      download
                      onClick={() => {
                        setIsDownloading(true);
                        setTimeout(() => setIsDownloading(false), 2500);
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.08] px-5 py-2.5 text-sm font-medium text-[#F0EEF2] backdrop-blur-sm transition-colors duration-150 hover:bg-white/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
                    >
                      {isDownloading ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#FAA613]" aria-hidden="true" />
                      ) : (
                        <Download className="h-4 w-4 text-[#B9ACB4]" aria-hidden="true" />
                      )}
                      {isDownloading ? "Starting…" : "Download"}
                    </a>
                  </div>

                  {!video.is_web_native && (
                    <p className="flex items-center gap-1.5 pt-1 text-xs text-[#9B9198]">
                      <Info className="h-3.5 w-3.5 shrink-0 text-[#FAA613]" aria-hidden="true" />
                      <span>
                        Non-web-native format ({video.file_name}). Download or open in Safari/VLC if audio only.
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Series Episodes */}
          {episodes.length > 0 && <EpisodeList episodes={episodes} />}
        </main>
      )}

      <Footer />
    </AppShell>
  );
}
