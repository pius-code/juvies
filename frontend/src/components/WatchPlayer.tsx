"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Info,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { EpisodeList } from "@/components/EpisodeList";
import {
  apiUrl,
  fetchVideo,
  formatDuration,
  formatEpisodeTag,
  formatFileSize,
  getBackdropSrc,
} from "@/lib/api";
import { getVideoProgress, saveVideoProgress } from "@/lib/watch-progress";
import type { VideoItem } from "@/types/video";

interface WatchPlayerProps {
  videoId: string;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

export function WatchPlayer({ videoId }: WatchPlayerProps) {
  const [video, setVideo] = useState<VideoItem | null>(null);
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const loading = resolvedId !== videoId;

  useEffect(() => {
    let cancelled = false;

    fetchVideo(videoId)
      .then((item) => {
        if (cancelled) return;
        setVideo(item);
        setCurrentTime(0);
        setDuration(item.duration || 0);
        setIsPlaying(false);
        setIsBuffering(false);
        setVideoError(null);
        setError(null);
        setResolvedId(videoId);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load video");
          setResolvedId(videoId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [videoId]);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
      }
    }, 2400);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      setVideoError(null);
      setIsBuffering(true);
      void el.play().catch(() => {
        setIsBuffering(false);
      });
    } else {
      el.pause();
      setIsBuffering(false);
    }
    scheduleHide();
  }, [scheduleHide]);

  const toggleMute = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
    scheduleHide();
  }, [scheduleHide]);

  const toggleFullscreen = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (!document.fullscreenElement) {
      void stage.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      const el = videoRef.current;
      if (!el) return;

      if (
        e.key === " " ||
        e.key.toLowerCase() === "k" ||
        e.key === "MediaPlayPause" ||
        e.keyCode === 10252
      ) {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "MediaPlay" || e.keyCode === 415) {
        e.preventDefault();
        if (el.paused) togglePlay();
      } else if (e.key === "MediaPause" || e.keyCode === 19) {
        e.preventDefault();
        if (!el.paused) togglePlay();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "ArrowRight" || e.key === "MediaFastForward" || e.keyCode === 417) {
        e.preventDefault();
        el.currentTime = Math.min(el.duration || duration, el.currentTime + 10);
        scheduleHide();
      } else if (e.key === "ArrowLeft" || e.key === "MediaRewind" || e.keyCode === 412) {
        e.preventDefault();
        el.currentTime = Math.max(0, el.currentTime - 10);
        scheduleHide();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [duration, scheduleHide, toggleFullscreen, toggleMute, togglePlay]);

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el || !video) return;
    if (el.duration && Number.isFinite(el.duration)) {
      setDuration(el.duration);
    }
    const saved = getVideoProgress(video.id);
    if (saved && saved.currentTime >= 5 && saved.currentTime < (el.duration || saved.duration) * 0.95) {
      el.currentTime = saved.currentTime;
      setCurrentTime(saved.currentTime);
    }
  };

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !video) return;
    setCurrentTime(el.currentTime);
    const now = Date.now();
    if (now - lastSavedRef.current > 3000) {
      lastSavedRef.current = now;
      saveVideoProgress(video.id, el.currentTime, el.duration || video.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = next;
    setCurrentTime(next);
    scheduleHide();
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    const el = videoRef.current;
    if (!el) return;
    el.volume = next;
    el.muted = next === 0;
    setVolume(next);
    setIsMuted(next === 0);
    scheduleHide();
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const episodes = video?.episodes ?? [];
  const epTag = video ? formatEpisodeTag(video.season, video.episode) : "";
  const currentEpIdx = video ? episodes.findIndex((e) => e.id === video.id) : -1;
  const nextEpisode =
    currentEpIdx >= 0 && currentEpIdx + 1 < episodes.length
      ? episodes[currentEpIdx + 1]
      : null;
  const nextEpTag = nextEpisode
    ? formatEpisodeTag(nextEpisode.season, nextEpisode.episode)
    : "";

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7] text-[#16131A]">
      {/* Floating Glass Pill Bar */}
      <header className="pointer-events-none sticky top-0 z-40 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
        <div className="pointer-events-auto mx-auto flex h-14 max-w-[960px] items-center justify-between gap-4 rounded-2xl border border-black/[0.08] bg-[#FAFAFA] px-3 shadow-[0_4px_20px_rgba(22,19,26,0.08)] sm:px-4">
          <Link
            href={video ? `/title/${video.id}` : "/"}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F5F5F7] px-3.5 py-1.5 text-sm font-medium text-[#16131A] transition-colors duration-200 hover:bg-black/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            <ArrowLeft className="h-4 w-4 text-[#F44708]" aria-hidden="true" />
            <span>Back</span>
          </Link>

          <p className="font-display min-w-0 truncate text-sm font-semibold tracking-tight text-[#16131A] sm:text-[15px]">
            {video ? (epTag ? `${video.title} · ${epTag}` : video.title) : "Loading…"}
          </p>

          <div className="flex shrink-0 items-center gap-2">
            {nextEpisode && (
              <Link
                href={`/watch/${nextEpisode.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F44708] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                <span>Next {nextEpTag}</span>
              </Link>
            )}
            {video ? (
              <a
                href={apiUrl(video.download_url)}
                download
                onClick={() => {
                  setIsDownloading(true);
                  setTimeout(() => setIsDownloading(false), 2500);
                }}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F5F5F7] px-3.5 py-1.5 text-sm font-medium text-[#16131A] transition-colors duration-200 hover:bg-black/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                {isDownloading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#F44708]" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4 text-[#5E5A66]" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isDownloading ? "Starting…" : "Download"}
                </span>
              </a>
            ) : (
              <span className="w-16 shrink-0" />
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto mt-6 w-full max-w-[1320px] flex-1 space-y-8 px-4 pb-16 sm:px-6 lg:px-8">
        {loading ? (
          <div className="aspect-video w-full animate-pulse rounded-[20px] border border-black/[0.06] bg-[#E5E5EA]" />
        ) : error || !video ? (
          <div
            aria-live="polite"
            className="mx-auto max-w-md space-y-4 rounded-3xl border border-white/[0.1] bg-[#221B24] p-8 text-center shadow-[0_16px_48px_rgba(0,0,0,0.45)]"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F44708]/20 text-[#F44708]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-semibold text-white">Video unavailable</h1>
              <p className="text-sm text-[#B9ACB4]">{error ?? "Video not found"}</p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F44708] to-[#A10702] px-6 py-2.5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
            >
              Return Home
            </Link>
          </div>
        ) : (
          <>
            {/* Minimal Cinema Video Stage */}
            <div
              ref={stageRef}
              onMouseMove={scheduleHide}
              onMouseLeave={() => {
                if (isPlaying) setControlsVisible(false);
              }}
              className={`group relative aspect-video w-full overflow-hidden bg-black ${
                isFullscreen
                  ? "rounded-none border-0"
                  : "rounded-[20px] border border-white/[0.06] shadow-[0_16px_48px_rgba(0,0,0,0.6)]"
              }`}
            >
              <video
                ref={videoRef}
                key={video.id}
                src={apiUrl(video.stream_url)}
                poster={getBackdropSrc(video)}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onDoubleClick={toggleFullscreen}
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onWaiting={() => setIsBuffering(true)}
                onPlaying={() => {
                  setIsPlaying(true);
                  setIsBuffering(false);
                  setVideoError(null);
                  scheduleHide();
                }}
                onCanPlay={() => setIsBuffering(false)}
                onError={() => {
                  setIsPlaying(false);
                  setIsBuffering(false);
                  setVideoError("Unable to play this video in the browser. Try downloading it instead.");
                }}
                onPlay={() => {
                  setIsPlaying(true);
                  scheduleHide();
                }}
                onPause={() => {
                  setIsPlaying(false);
                  setIsBuffering(false);
                  setControlsVisible(true);
                  if (videoRef.current) {
                    saveVideoProgress(
                      video.id,
                      videoRef.current.currentTime,
                      videoRef.current.duration || video.duration
                    );
                  }
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  setIsBuffering(false);
                  setControlsVisible(true);
                  saveVideoProgress(video.id, duration, duration);
                }}
                className="h-full w-full cursor-pointer bg-black object-contain"
              />

              {/* Buffering / Starting Spinner */}
              {isBuffering && !videoError && (
                <div
                  aria-label="Loading video"
                  className="pointer-events-none absolute top-1/2 left-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md sm:h-16 sm:w-16"
                >
                  <Loader2 className="h-6 w-6 animate-spin sm:h-7 sm:w-7" aria-hidden="true" />
                </div>
              )}

              {/* Playback Error Overlay */}
              {videoError && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center backdrop-blur-sm">
                  <AlertCircle className="h-8 w-8 text-[#F44708]" aria-hidden="true" />
                  <p className="max-w-sm text-sm text-white/90">{videoError}</p>
                  <a
                    href={apiUrl(video.download_url)}
                    download
                    className="inline-flex items-center gap-2 rounded-full bg-[#F44708] px-5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download File
                  </a>
                </div>
              )}

              {/* Center Play Button Overlay when paused */}
              {!isPlaying && !isBuffering && !videoError && (
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Play video"
                  className="absolute top-1/2 left-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-transform duration-200 hover:scale-105 hover:bg-[#F44708] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613] sm:h-16 sm:w-16"
                >
                  <Play className="h-5 w-5 fill-current pl-0.5 sm:h-7 sm:w-7" aria-hidden="true" />
                </button>
              )}

              {/* Floating Minimal Control Bar */}
              <div
                className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3 pt-4 pb-2 transition-opacity duration-200 sm:px-6 sm:pt-10 sm:pb-4 ${
                  controlsVisible || !isPlaying ? "opacity-100" : "opacity-0"
                }`}
              >
                {/* Glowing Molten-to-Gold Progress Scrubber */}
                <div
                  className={`mb-1.5 flex items-center sm:mb-3 ${
                    controlsVisible || !isPlaying ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                >
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.5}
                    value={currentTime}
                    onChange={handleSeek}
                    aria-label="Seek video"
                    className="player-scrubber w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #F44708 0%, #FAA613 ${progressPct}%, rgba(255,255,255,0.18) ${progressPct}%)`,
                    }}
                  />
                </div>

                <div
                  className={`flex items-center justify-between gap-2 sm:gap-4 ${
                    controlsVisible || !isPlaying ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? "Pause" : "Play"}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F0F0F5] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
                    >
                      {isBuffering ? (
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      ) : isPlaying ? (
                        <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="h-5 w-5 fill-current pl-0.5" aria-hidden="true" />
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={isMuted ? "Unmute" : "Mute"}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F0F0F5] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F]"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-5 w-5" aria-hidden="true" />
                        )}
                      </button>

                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        aria-label="Volume"
                        className="hidden h-1 w-20 cursor-pointer appearance-none rounded-full bg-white/20 accent-[#FF5A5F] sm:block"
                      />
                    </div>

                    <span className="pl-1 text-[13px] font-normal tabular-nums text-[#9B9BAF]">
                      {formatClock(currentTime)}{" "}
                      <span className="text-[#5E5E72]">/ {formatClock(duration)}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F0F0F5] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F]"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Maximize className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Codec Notice */}
            {!video.is_web_native && (
              <div className="flex items-start gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 text-xs leading-relaxed text-[#5E5A66] sm:text-sm">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F44708]" aria-hidden="true" />
                <span>
                  This file (<strong className="font-medium text-[#16131A]">{video.file_name}</strong>)
                  may use MKV or HEVC. If you only hear audio in Chrome or Firefox, tap{" "}
                  <strong className="font-medium text-[#16131A]">Download</strong> or open in Safari/VLC.
                </span>
              </div>
            )}

            {/* Metadata & Synopsis */}
            <section className="space-y-3 border-b border-black/[0.06] pb-8">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#5E5A66]">
                {video.release_year && <span className="font-semibold text-[#F44708]">{video.release_year}</span>}
                {formatDuration(video.duration) && (
                  <>
                    {video.release_year && <span aria-hidden="true" className="text-[#8A8694]">·</span>}
                    <span>{formatDuration(video.duration)}</span>
                  </>
                )}
                {video.genres && (
                  <>
                    <span aria-hidden="true" className="text-[#8A8694]">·</span>
                    <span>{video.genres}</span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#8A8694]">·</span>
                <span className="text-[#8A8694]">{formatFileSize(video.file_size)}</span>
              </div>

              <h1 className="font-display text-balance text-2xl font-bold tracking-[-0.02em] text-[#16131A] sm:text-3xl">
                {video.title}
                {epTag && (
                  <span className="ml-3 align-middle font-mono text-base font-semibold text-[#F44708]">
                    {epTag}
                  </span>
                )}
              </h1>

              {video.description && (
                <p className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-[#5E5A66] sm:text-base">
                  {video.description}
                </p>
              )}
            </section>
          </>
        )}

        {episodes.length > 1 && video && (
          <div className="pt-2">
            <EpisodeList episodes={episodes} activeEpisodeId={video.id} compact />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
