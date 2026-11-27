"use client";

import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import { formatFileSize, getPosterSrc } from "@/lib/api";
import type { VideoItem } from "@/types/video";

interface QuickPicksRowProps {
  videos: VideoItem[];
}

export function QuickPicksRow({ videos }: QuickPicksRowProps) {
  const picks = videos.slice(0, 6);
  if (picks.length === 0) return null;

  return (
    <section
      aria-label="Quick picks"
      className="mx-auto w-full max-w-[1320px] space-y-3 px-4 sm:px-6 lg:px-8"
    >
      <h2 className="font-display text-[17px] font-semibold tracking-tight text-[#16131A] sm:text-lg">
        Quick Picks
      </h2>

      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
        {picks.map((video) => {
          const epCount = video.episode_count ?? 1;
          const primaryGenre =
            video.genres.split(",")[0]?.trim() ||
            (video.series_key || epCount > 1 ? "TV Show" : "Movie");

          return (
            <Link
              key={video.id}
              href={`/title/${video.id}`}
              className="group flex w-56 shrink-0 snap-start items-center gap-3 rounded-xl border border-black/[0.06] bg-white p-2.5 shadow-[0_2px_8px_rgba(22,19,26,0.04)] transition-shadow duration-150 hover:shadow-[0_6px_16px_rgba(22,19,26,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] sm:w-64"
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#ECECEF]">
                <Image
                  src={getPosterSrc(video)}
                  alt={video.title}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                >
                  <Play className="h-3.5 w-3.5 fill-white text-white" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[13px] font-semibold text-[#16131A]">{video.title}</h3>
                <div className="flex items-center gap-1.5 text-[11px] text-[#8A8694]">
                  <span className="truncate">
                    {epCount > 1 ? `${epCount} ep` : primaryGenre}
                  </span>
                  <span>·</span>
                  <span className="truncate">{formatFileSize(video.file_size)}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
