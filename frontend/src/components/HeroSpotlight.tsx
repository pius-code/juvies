"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ChevronUp, Download, Info, Play } from "lucide-react";
import { apiUrl, formatDuration, getBackdropSrc } from "@/lib/api";
import type { VideoItem } from "@/types/video";

interface HeroSpotlightProps {
  videos: VideoItem[];
}

const MAX_SLIDES = 5;
const AUTO_ADVANCE_MS = 8000;

export function HeroSpotlight({ videos }: HeroSpotlightProps) {
  const slides = videos.slice(0, MAX_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedBackdrops, setFailedBackdrops] = useState<Record<number, boolean>>({});

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeVideo = slides[safeIndex];

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  if (!activeVideo) return null;

  const duration = formatDuration(activeVideo.duration);
  const genres = activeVideo.genres
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean)
    .slice(0, 3);
  const epCount = activeVideo.episode_count ?? 1;

  return (
    <section
      aria-label="Featured titles"
      className="mx-auto w-full max-w-[1320px] px-4 pt-5 sm:px-6 lg:px-8"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="relative flex min-h-[340px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-[#16131A] shadow-[0_12px_36px_rgba(22,19,26,0.12)] sm:min-h-[400px] lg:min-h-[430px]">
        {/* Backdrop */}
        <div className="absolute inset-0">
          {!failedBackdrops[activeVideo.id] ? (
            <Image
              key={activeVideo.id}
              src={getBackdropSrc(activeVideo)}
              alt=""
              fill
              priority
              sizes="(max-width: 1320px) 100vw, 1320px"
              onError={() =>
                setFailedBackdrops((prev) => ({ ...prev, [activeVideo.id]: true }))
              }
              className="object-cover object-[75%_25%]"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#2C2330] to-[#16131A]" />
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#16131A]/95 via-[#16131A]/70 to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#16131A]/90 via-transparent to-transparent"
          />
        </div>

        {/* Content */}
        <div className="relative z-10 flex items-end justify-between gap-4 p-6 sm:p-9 lg:p-10">
          <div className="max-w-lg space-y-3.5">
            {genres.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}

            <h1 className="font-display text-balance text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              {activeVideo.title}
            </h1>

            <div className="flex items-center gap-2 text-[13px] text-white/75">
              <span className="font-semibold text-[#FAA613]">
                {epCount > 1 || activeVideo.series_key
                  ? `Series · ${epCount} ep`
                  : "Movie"}
              </span>
              {activeVideo.release_year && <span>· {activeVideo.release_year}</span>}
              {duration && <span>· {duration}</span>}
            </div>

            {activeVideo.description && (
              <p className="line-clamp-2 max-w-md text-[13px] leading-relaxed text-white/70 sm:text-[14px]">
                {activeVideo.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href={`/watch/${activeVideo.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-[13px] font-semibold text-[#16131A] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Watch
              </Link>

              <a
                href={apiUrl(activeVideo.download_url)}
                download
                aria-label={`Download ${activeVideo.title}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[13px] font-medium text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download
              </a>

              <Link
                href={`/title/${activeVideo.id}`}
                aria-label={`Details for ${activeVideo.title}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
              >
                <Info className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Up / Down slide controls */}
          {slides.length > 1 && (
            <div className="hidden flex-col gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
                }
                aria-label="Previous title"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
              >
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                aria-label="Next title"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#16131A] shadow transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
