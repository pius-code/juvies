"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Film,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Footer } from "@/components/Footer";
import { type CategoryFilter } from "@/components/Navbar";
import { PosterCard } from "@/components/PosterCard";
import { fetchCatalog } from "@/lib/api";
import { getAllWatchProgress } from "@/lib/watch-progress";
import type { VideoItem } from "@/types/video";

const PAGE_SIZE = 36;

function parseKind(raw: string | null): CategoryFilter {
  if (raw === "movies" || raw === "shows") return raw;
  return "all";
}

function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function buildPageWindow(current: number, totalPages: number): (number | "dots")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "dots")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push("dots");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push("dots");
  pages.push(totalPages);
  return pages;
}

export function BrowseCatalogClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialKind = parseKind(searchParams.get("kind"));
  const initialQuery = searchParams.get("q") ?? "";
  const initialPage = parsePage(searchParams.get("page"));

  const [category, setCategory] = useState<CategoryFilter>(initialKind);
  const [search, setSearch] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [page, setPage] = useState(initialPage);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [total, setTotal] = useState(0);
  const [resolvedKey, setResolvedKey] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Record<number, number>>({});

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 220);
    return () => clearTimeout(timer);
  }, [search]);

  const requestKey = `${category}:${debouncedSearch}:${page}:${retryTick}`;
  const loading = resolvedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;
    const offset = (page - 1) * PAGE_SIZE;

    fetchCatalog({
      search: debouncedSearch || undefined,
      kind: category === "movies" ? "movies" : category === "shows" ? "shows" : undefined,
      limit: PAGE_SIZE,
      offset,
    })
      .then((res) => {
        if (cancelled) return;
        const entries = getAllWatchProgress();
        const map: Record<number, number> = {};
        for (const entry of entries) {
          map[entry.videoId] = (entry.currentTime / entry.duration) * 100;
        }
        setProgressMap(map);
        setVideos(res.items);
        setTotal(res.total);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load catalog");
          setResolvedKey(requestKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [category, debouncedSearch, page, requestKey]);

  const syncUrl = useCallback(
    (nextCat: CategoryFilter, nextQuery: string, nextPage: number) => {
      const qs = new URLSearchParams();
      if (nextCat !== "all") qs.set("kind", nextCat);
      if (nextQuery.trim()) qs.set("q", nextQuery.trim());
      if (nextPage > 1) qs.set("page", String(nextPage));
      const str = qs.toString();
      router.replace(str ? `/browse?${str}` : "/browse", { scroll: false });
    },
    [router]
  );

  const handleCategoryChange = (next: CategoryFilter) => {
    setCategory(next);
    setSelectedGenre(null);
    setPage(1);
    syncUrl(next, debouncedSearch, 1);
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    syncUrl(category, debouncedSearch, nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const { availableGenres, visibleVideos } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of videos) {
      for (const raw of v.genres.split(",")) {
        const g = raw.trim();
        if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
      }
    }
    const genreList = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name]) => name);

    const filtered = selectedGenre
      ? videos.filter((v) =>
          v.genres
            .split(",")
            .map((g) => g.trim().toLowerCase())
            .includes(selectedGenre.toLowerCase())
        )
      : videos;

    return { availableGenres: genreList, visibleVideos: filtered };
  }, [videos, selectedGenre]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(total, safePage * PAGE_SIZE);
  const pageWindow = buildPageWindow(safePage, totalPages);

  const heading =
    category === "movies"
      ? "All Movies"
      : category === "shows"
        ? "All TV Shows"
        : "All Titles";

  return (
    <AppShell
      category={category}
      activePage="browse"
      onCategoryChange={handleCategoryChange}
      search={search}
      onSearchChange={handleSearchChange}
      genres={availableGenres}
      selectedGenre={selectedGenre}
      onGenreSelect={setSelectedGenre}
      totalTitles={total}
    >
      <main id="main-content" className="mx-auto w-full max-w-[1320px] flex-1 space-y-6 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E5A66] transition-colors hover:text-[#F44708]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Home
            </Link>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#16131A]">
              {debouncedSearch ? `Results for “${debouncedSearch}”` : heading}
              {selectedGenre && (
                <span className="ml-2 text-base font-semibold text-[#F44708]">
                  · {selectedGenre}
                </span>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["all", "movies", "shows"] as const).map((kindKey) => {
              const active = category === kindKey;
              const label =
                kindKey === "all" ? "All" : kindKey === "movies" ? "Movies" : "Shows";
              return (
                <button
                  key={kindKey}
                  type="button"
                  onClick={() => handleCategoryChange(kindKey)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                    active
                      ? "bg-[#16131A] text-white"
                      : "border border-black/[0.08] bg-white text-[#5E5A66] hover:text-[#16131A]"
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {!loading && total > 0 && (
              <span className="ml-2 text-xs font-medium tabular-nums text-[#5E5A66]">
                {startIdx.toLocaleString()}–{endIdx.toLocaleString()} of{" "}
                {total.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {/* Grid Body */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {Array.from({ length: 18 }).map((_, idx) => (
              <div key={idx} className="aspect-[2/3] w-full animate-pulse rounded-xl bg-[#E5E5EA]" />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-black/[0.08] bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-7 w-7 text-[#F44708]" aria-hidden="true" />
            <p className="text-sm text-[#5E5A66]">{error}</p>
            <button
              type="button"
              onClick={() => setRetryTick((t) => t + 1)}
              className="inline-flex items-center gap-2 rounded-full bg-[#F44708] px-5 py-2 text-xs font-semibold text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try Again
            </button>
          </div>
        ) : visibleVideos.length === 0 ? (
          <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-black/[0.08] bg-white p-8 text-center shadow-sm">
            <Film className="mx-auto h-7 w-7 text-[#8A8694]" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#16131A]">No matching titles</p>
            <p className="text-xs text-[#5E5A66]">
              Try clearing your search or switching between Movies and Shows.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {visibleVideos.map((video, idx) => (
                <PosterCard
                  key={video.id}
                  video={video}
                  fluid
                  eager={idx < 6}
                  progressPercent={progressMap[video.id]}
                />
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav
                aria-label="Catalog pagination"
                className="flex flex-wrap items-center justify-center gap-1.5 pt-6"
              >
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => handlePageChange(safePage - 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3.5 text-xs font-semibold text-[#16131A] transition-colors hover:bg-black/[0.04] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>

                {pageWindow.map((entry, idx) =>
                  entry === "dots" ? (
                    <span key={`dots-${idx}`} className="px-2 text-xs text-[#8A8694]">
                      …
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => handlePageChange(entry)}
                      aria-current={entry === safePage ? "page" : undefined}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                        entry === safePage
                          ? "bg-[#F44708] text-white shadow-sm"
                          : "border border-black/[0.08] bg-white text-[#5E5A66] hover:text-[#16131A]"
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => handlePageChange(safePage + 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3.5 text-xs font-semibold text-[#16131A] transition-colors hover:bg-black/[0.04] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </main>

      <Footer />
    </AppShell>
  );
}
