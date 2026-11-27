"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { PosterCard } from "@/components/PosterCard";
import type { VideoItem } from "@/types/video";

interface VideoRowProps {
  title: string;
  subtitle?: string;
  videos: VideoItem[];
  onSelect?: (video: VideoItem) => void;
  getHref?: (video: VideoItem) => string;
  getProgress?: (video: VideoItem) => number | undefined;
  eagerCount?: number;
  viewAllHref?: string;
}

export function VideoRow({
  title,
  subtitle,
  videos,
  onSelect,
  getHref,
  getProgress,
  eagerCount = 0,
  viewAllHref,
}: VideoRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (videos.length === 0) return null;

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.78, behavior: "smooth" });
  };

  return (
    <section aria-label={title} className="space-y-3">
      <div className="mx-auto flex max-w-[1320px] items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="space-y-0.5">
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-[#16131A] sm:text-lg">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[13px] text-[#5E5A66]">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-[12px] font-semibold text-[#16131A] transition-colors hover:border-[#F44708]/40 hover:text-[#F44708] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
            >
              <span>View all</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          )}

          {videos.length > 5 && (
            <div className="hidden items-center gap-1 md:flex">
              <button
                type="button"
                onClick={() => scrollBy(-1)}
                aria-label={`Scroll ${title} left`}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#5E5A66] transition-colors duration-150 hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollBy(1)}
                aria-label={`Scroll ${title} right`}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#5E5A66] transition-colors duration-150 hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar mx-auto flex max-w-[1320px] snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-8"
      >
        {videos.map((video, idx) => (
          <PosterCard
            key={video.id}
            video={video}
            onSelect={onSelect}
            href={getHref ? getHref(video) : undefined}
            progressPercent={getProgress ? getProgress(video) : undefined}
            eager={idx < eagerCount}
          />
        ))}
      </div>
    </section>
  );
}
