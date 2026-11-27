"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Film, Play } from "lucide-react";
import { formatDuration, getPosterSrc } from "@/lib/api";
import type { VideoItem } from "@/types/video";

interface PosterCardProps {
  video: VideoItem;
  href?: string;
  onSelect?: (video: VideoItem) => void;
  eager?: boolean;
  fluid?: boolean;
  progressPercent?: number;
}

export function PosterCard({
  video,
  href,
  onSelect,
  eager = false,
  fluid = false,
  progressPercent,
}: PosterCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const duration = formatDuration(video.duration);
  const primaryGenre = video.genres.split(",")[0]?.trim();
  const targetHref = href ?? `/title/${video.id}`;
  const widthClass = fluid ? "w-full" : "w-[144px] shrink-0 snap-start sm:w-[164px] lg:w-[184px]";

  const card = (
    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[#ECECEF] shadow-[0_4px_16px_rgba(22,19,26,0.08)] transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_24px_rgba(22,19,26,0.14)]">
      {!imgFailed ? (
        <Image
          src={getPosterSrc(video)}
          alt={video.title}
          fill
          loading={eager ? "eager" : "lazy"}
          sizes={fluid ? "(max-width: 640px) 46vw, (max-width: 1024px) 24vw, 184px" : "(max-width: 640px) 144px, 184px"}
          onError={() => setImgFailed(true)}
          className="object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#ECECEF] p-3 text-center">
          <Film className="h-6 w-6 text-[#8A8694]" aria-hidden="true" />
          <span className="line-clamp-3 text-[11px] font-medium text-[#5E5A66]">
            {video.title}
          </span>
        </div>
      )}

      {/* Bottom gradient + title */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-3 pt-12"
      >
        <p className="line-clamp-2 pr-8 text-[12px] font-semibold leading-snug text-white">
          {video.title}
        </p>
        <div className="mt-0.5 flex items-center gap-1 text-[10px] text-white/70">
          {primaryGenre && <span className="truncate">{primaryGenre}</span>}
          {primaryGenre && duration && <span>·</span>}
          {duration && <span>{duration}</span>}
        </div>
      </div>

      {/* Accent play button */}
      <span
        aria-hidden="true"
        className="absolute right-2.5 bottom-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#F44708] text-white shadow-md transition-transform duration-150 group-hover:scale-110"
      >
        <Play className="h-3 w-3 fill-current pl-0.5" />
      </span>

      {/* Watch progress bar */}
      {typeof progressPercent === "number" && progressPercent > 0 && (
        <div
          aria-label={`${Math.round(progressPercent)}% watched`}
          className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25"
        >
          <div
            className="h-full bg-[#F44708]"
            style={{ width: `${Math.min(100, Math.max(4, progressPercent))}%` }}
          />
        </div>
      )}

      {/* Episode count badge */}
      {(video.episode_count ?? 1) > 1 && (
        <span className="absolute top-2 left-2 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white backdrop-blur-sm">
          {video.episode_count} ep
        </span>
      )}
    </div>
  );

  return (
    <article className={`group relative ${widthClass}`}>
      {onSelect ? (
        <button
          type="button"
          onClick={() => onSelect(video)}
          aria-label={`Open details for ${video.title}`}
          className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
        >
          {card}
        </button>
      ) : (
        <Link
          href={targetHref}
          aria-label={`View ${video.title}`}
          className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
        >
          {card}
        </Link>
      )}
    </article>
  );
}
