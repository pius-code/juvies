"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Download, Info, Play, X } from "lucide-react";
import { EpisodeList } from "@/components/EpisodeList";
import {
  apiUrl,
  fetchVideo,
  formatDuration,
  formatFileSize,
  getBackdropSrc,
} from "@/lib/api";
import type { VideoItem } from "@/types/video";

interface VideoDetailModalProps {
  video: VideoItem | null;
  onClose: () => void;
}

export function VideoDetailModal({ video, onClose }: VideoDetailModalProps) {
  const [episodes, setEpisodes] = useState<VideoItem[]>([]);
  const [loadedForId, setLoadedForId] = useState<number | null>(null);

  useEffect(() => {
    if (!video) return;
    let cancelled = false;

    if (video.series_key) {
      fetchVideo(video.id)
        .then((detail) => {
          if (!cancelled) {
            setEpisodes(detail.episodes ?? []);
            setLoadedForId(video.id);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setEpisodes([]);
            setLoadedForId(video.id);
          }
        });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelled = true;
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [video, onClose]);

  if (!video) return null;

  const modalEpisodes = video.series_key && loadedForId === video.id ? episodes : [];
  const duration = formatDuration(video.duration);
  const fileSize = formatFileSize(video.file_size);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-video-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-[20px] border border-white/[0.1] bg-[#221B24] shadow-[0_16px_48px_rgba(0,0,0,0.65)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="glass glass-hover absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Backdrop Header */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#2C2330]">
          <Image
            src={getBackdropSrc(video)}
            alt={video.title}
            fill
            sizes="(max-width: 768px) 100vw, 672px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#221B24] via-[#221B24]/35 to-transparent" />
        </div>

        {/* Body */}
        <div className="space-y-4 p-6 sm:p-8">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#B9ACB4]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FAA613]/40 bg-[#FAA613]/20 px-2.5 py-0.5 text-xs font-semibold text-[#FFD175]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FAA613]" aria-hidden="true" />
                {video.series_key ? "TV Show" : "Movie"}
              </span>
              {video.release_year && <span className="font-semibold text-[#FAA613]">{video.release_year}</span>}
              {duration && (
                <>
                  <span aria-hidden="true" className="text-[#7F717A]">·</span>
                  <span>{duration}</span>
                </>
              )}
              <span aria-hidden="true" className="text-[#7F717A]">·</span>
              <span className="text-[#7F717A]">{fileSize}</span>
            </div>

            <h2
              id="modal-video-title"
              className="font-display text-balance text-2xl font-bold tracking-[-0.02em] text-white sm:text-3xl"
            >
              {video.title}
            </h2>

            {video.genres && (
              <p className="text-[13px] text-[#D8F3A4]">{video.genres}</p>
            )}
          </div>

          {video.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#E3D8DF]/85 sm:text-base">
              {video.description}
            </p>
          )}

          {!video.is_web_native && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#FAA613]/25 bg-[#2C2330] p-3.5 text-xs leading-relaxed text-[#E3D8DF]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FAA613]" aria-hidden="true" />
              <span>
                This file uses a non-web-native container/codec (
                <strong className="font-medium text-white">{video.file_name}</strong>).
                Download or open in Safari/VLC if it plays audio-only in your browser.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={`/watch/${video.id}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F44708] to-[#A10702] px-6 py-3 text-sm font-semibold text-white shadow-[0_6px_24px_rgba(244,71,8,0.4)] transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613] sm:flex-none"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Watch Now
            </Link>

            <a
              href={apiUrl(video.download_url)}
              download
              className="glass glass-hover inline-flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613] sm:flex-none"
            >
              <Download className="h-4 w-4 text-[#FAA613]" aria-hidden="true" />
              Download
            </a>
          </div>

          {modalEpisodes.length > 0 && <EpisodeList episodes={modalEpisodes} compact />}
        </div>
      </div>
    </div>
  );
}
