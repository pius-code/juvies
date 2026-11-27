"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Play } from "lucide-react";
import { apiUrl, formatDuration, formatEpisodeTag, formatFileSize } from "@/lib/api";
import type { VideoItem } from "@/types/video";

interface EpisodeListProps {
  episodes: VideoItem[];
  activeEpisodeId?: number;
  compact?: boolean;
}

export function EpisodeList({
  episodes,
  activeEpisodeId,
  compact = false,
}: EpisodeListProps) {
  const seasons = useMemo(() => {
    const map = new Map<number, VideoItem[]>();
    for (const ep of episodes) {
      const s = ep.season ?? 1;
      const list = map.get(s) ?? [];
      list.push(ep);
      map.set(s, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a - b);
  }, [episodes]);

  const defaultSeason = useMemo(() => {
    const active = episodes.find((e) => e.id === activeEpisodeId);
    if (active?.season != null) return active.season;
    return seasons[0]?.[0] ?? 1;
  }, [activeEpisodeId, episodes, seasons]);

  const [selectedSeason, setSelectedSeason] = useState<number>(defaultSeason);
  const currentSeason = seasons.some(([s]) => s === selectedSeason)
    ? selectedSeason
    : (seasons[0]?.[0] ?? 1);
  const visibleEpisodes = seasons.find(([s]) => s === currentSeason)?.[1] ?? episodes;

  if (episodes.length === 0) return null;

  return (
    <section
      aria-label="Episodes"
      className={compact ? "space-y-3" : "mx-auto max-w-[1320px] space-y-4 px-4 sm:px-6 lg:px-8"}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#16131A] sm:text-xl">
            Episodes
          </h2>
          <span className="rounded-full bg-[#F44708]/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#F44708]">
            {episodes.length}
          </span>
        </div>

        {seasons.length > 1 && (
          <div role="tablist" aria-label="Seasons" className="flex flex-wrap gap-1.5">
            {seasons.map(([seasonNum]) => {
              const isSelected = seasonNum === currentSeason;
              return (
                <button
                  key={seasonNum}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setSelectedSeason(seasonNum)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                    isSelected
                      ? "bg-[#F44708] text-white"
                      : "border border-black/[0.08] bg-white text-[#5E5A66] hover:text-[#16131A]"
                  }`}
                >
                  Season {seasonNum}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="divide-y divide-black/[0.06] overflow-hidden rounded-2xl border border-black/[0.06] bg-[#FAFAFA] shadow-[0_2px_12px_rgba(22,19,26,0.04)]">
        {visibleEpisodes.map((ep) => {
          const isCurrent = ep.id === activeEpisodeId;
          const tag = formatEpisodeTag(ep.season, ep.episode) || `Ep ${ep.id}`;
          const dur = formatDuration(ep.duration);

          return (
            <div
              key={ep.id}
              className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors sm:px-5 ${
                isCurrent ? "bg-[#F44708]/[0.06]" : "hover:bg-black/[0.02]"
              }`}
            >
              <Link
                href={`/watch/${ep.id}`}
                className="flex min-w-0 flex-1 items-center gap-3.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    isCurrent
                      ? "bg-[#F44708] text-white shadow-[0_2px_10px_rgba(244,71,8,0.35)]"
                      : "bg-[#ECECEF] text-[#16131A]"
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current pl-0.5" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#F44708]">
                      {tag}
                    </span>
                    <span className="truncate text-sm font-semibold text-[#16131A]">
                      {ep.title}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-[#F44708]/12 px-2 py-0.5 text-[10px] font-semibold text-[#C23605]">
                        Playing
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#5E5A66]">
                    <span className="truncate max-w-[240px] sm:max-w-md">{ep.file_name}</span>
                    {dur && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{dur}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatFileSize(ep.file_size)}</span>
                    {!ep.is_web_native && (
                      <span className="rounded bg-[#688E26]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#4A661B]">
                        MKV
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              <a
                href={apiUrl(ep.download_url)}
                download
                aria-label={`Download ${ep.title} ${tag}`}
                title={`Download ${tag}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F5F7] text-[#5E5A66] transition-colors hover:border-[#F44708]/40 hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
