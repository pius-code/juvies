"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Film, LayoutGrid, Loader2, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Footer } from "@/components/Footer";
import { HeroSpotlight } from "@/components/HeroSpotlight";
import { type CategoryFilter } from "@/components/Navbar";
import { PosterCard } from "@/components/PosterCard";
import { QuickPicksRow } from "@/components/QuickPicksRow";
import { CatalogSkeleton } from "@/components/Skeletons";
import { VideoRow } from "@/components/VideoRow";
import { fetchCatalog } from "@/lib/api";
import { getAllWatchProgress } from "@/lib/watch-progress";
import type { VideoItem } from "@/types/video";

const PAGE_SIZE = 24;
const ROW_CAP = 12;

function parseCategory(raw: string | null): CategoryFilter {
  if (raw === "movies" || raw === "shows") return raw;
  return "all";
}

export function CatalogClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategory = parseCategory(searchParams.get("category"));
  const initialQuery = searchParams.get("q") ?? "";

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [totalVideos, setTotalVideos] = useState(0);
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [search, setSearch] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [resolvedKey, setResolvedKey] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Record<number, number>>({});
  const activeKeyRef = useRef<string>("");

  const requestKey = `${category}:${debouncedSearch}:${retryTick}`;
  const loading = resolvedKey !== requestKey;
  const hasMore = videos.length < totalVideos;

  useEffect(() => {
    activeKeyRef.current = requestKey;
  }, [requestKey]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 220);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    const kindParam =
      category === "movies" ? "movies" : category === "shows" ? "shows" : undefined;

    fetchCatalog({
      search: debouncedSearch || undefined,
      kind: kindParam,
      limit: PAGE_SIZE,
      offset: 0,
    })
      .then((res) => {
        if (!cancelled) {
          const entries = getAllWatchProgress();
          const map: Record<number, number> = {};
          for (const entry of entries) {
            map[entry.videoId] = (entry.currentTime / entry.duration) * 100;
          }
          setProgressMap(map);
          setVideos(res.items);
          setTotalVideos(res.total);
          setError(null);
          setLoadingMore(false);
          setResolvedKey(requestKey);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load catalog");
          setLoadingMore(false);
          setResolvedKey(requestKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [category, debouncedSearch, requestKey]);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    const keySnapshot = requestKey;
    const kindParam =
      category === "movies" ? "movies" : category === "shows" ? "shows" : undefined;

    setLoadingMore(true);
    fetchCatalog({
      search: debouncedSearch || undefined,
      kind: kindParam,
      limit: PAGE_SIZE,
      offset: videos.length,
    })
      .then((res) => {
        if (activeKeyRef.current !== keySnapshot) return;
        setVideos((prev) => {
          const seen = new Set(prev.map((v) => v.id));
          const merged = [...prev];
          for (const item of res.items) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          return merged;
        });
        setTotalVideos(res.total);
      })
      .catch(() => {
        // Keep currently loaded items intact if a page load fails
      })
      .finally(() => {
        if (activeKeyRef.current === keySnapshot) {
          setLoadingMore(false);
        }
      });
  }, [category, debouncedSearch, hasMore, loadingMore, requestKey, videos.length]);

  const handleRetry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setCategory("all");
    setSelectedGenre(null);
    setSearch("");
    setDebouncedSearch("");
  }, []);

  const handleSurpriseMe = useCallback(() => {
    if (videos.length === 0) return;
    const pick = videos[Math.floor(Math.random() * videos.length)];
    if (pick) router.push(`/title/${pick.id}`);
  }, [router, videos]);

  const {
    featured,
    continueWatching,
    movies,
    shows,
    genreGroups,
    availableGenres,
    genreFiltered,
  } = useMemo(() => {
    const withArtwork = videos.filter((v) => v.backdrop_url || v.poster_url);
    const featuredList = (withArtwork.length > 0 ? withArtwork : videos).slice(0, 5);
    const movieItems = videos.filter((v) => !v.series_key);
    const showItems = videos.filter((v) => Boolean(v.series_key));
    const continueItems = videos.filter((v) => (progressMap[v.id] ?? 0) > 0);

    const byGenre = new Map<string, VideoItem[]>();
    const genreCounts = new Map<string, number>();

    for (const v of videos) {
      for (const raw of v.genres.split(",")) {
        const g = raw.trim();
        if (!g) continue;
        genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
      }
    }

    for (const v of videos) {
      const first = v.genres.split(",")[0]?.trim();
      if (!first) continue;
      const list = byGenre.get(first) ?? [];
      list.push(v);
      byGenre.set(first, list);
    }

    const groups = Array.from(byGenre.entries())
      .filter(([, items]) => items.length >= 2)
      .slice(0, 4);

    const genresList = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name]) => name);

    const filteredByGenre = selectedGenre
      ? videos.filter((v) =>
          v.genres
            .split(",")
            .map((g) => g.trim().toLowerCase())
            .includes(selectedGenre.toLowerCase())
        )
      : [];

    return {
      featured: featuredList,
      continueWatching: continueItems,
      movies: movieItems,
      shows: showItems,
      genreGroups: groups,
      availableGenres: genresList,
      genreFiltered: filteredByGenre,
    };
  }, [videos, progressMap, selectedGenre]);

  return (
    <AppShell
      category={category}
      onCategoryChange={(next) => {
        setCategory(next);
        setSelectedGenre(null);
      }}
      search={search}
      onSearchChange={setSearch}
      genres={availableGenres}
      selectedGenre={selectedGenre}
      onGenreSelect={setSelectedGenre}
      continueWatching={continueWatching}
      totalTitles={totalVideos}
      onSurpriseMe={handleSurpriseMe}
    >
      {loading ? (
        <CatalogSkeleton />
      ) : error ? (
        <main
          id="main-content"
          aria-live="polite"
          className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-20 text-center"
        >
          <div className="w-full space-y-4 rounded-xl border border-white/[0.08] bg-[#1a1520] p-8">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#F44708]/15 text-[#F44708]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-semibold text-white">
                Cannot reach Juvies API
              </h1>
              <p className="text-sm text-white/50">{error}</p>
              <p className="text-xs text-white/30">
                Start the FastAPI backend on port 8000 and try again.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-lg bg-[#F44708] px-5 py-2 text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try Again
            </button>
          </div>
        </main>
      ) : videos.length === 0 ? (
        <main
          id="main-content"
          aria-live="polite"
          className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-20 text-center"
        >
          <div className="w-full space-y-4 rounded-xl border border-white/[0.08] bg-[#1a1520] p-8">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.06] text-white/30">
              <Film className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-semibold text-white">
                {debouncedSearch ? "No matching titles" : "Your library is empty"}
              </h1>
              <p className="text-sm leading-relaxed text-white/50">
                {debouncedSearch
                  ? `Nothing matched "${debouncedSearch}". Try another term.`
                  : "Send a movie or recording to @Jupiesbot on Telegram. It shows up here automatically."}
              </p>
            </div>
            {(debouncedSearch || category !== "all" || selectedGenre) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.06] px-5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAA613]"
              >
                Reset Filters
              </button>
            )}
          </div>
        </main>
      ) : debouncedSearch ? (
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-5 pt-8 pb-16 sm:px-8"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h1 className="font-display text-xl font-semibold tracking-tight text-[#16131A]">
              Results for &ldquo;{debouncedSearch}&rdquo;
            </h1>
            <span className="text-sm tabular-nums text-[#5E5A66]">
              {totalVideos} {totalVideos === 1 ? "title" : "titles"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {videos.map((video, idx) => (
              <PosterCard
                key={video.id}
                video={video}
                fluid
                eager={idx < 6}
                progressPercent={progressMap[video.id]}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-6 py-2.5 text-sm font-semibold text-[#16131A] shadow-sm transition-colors hover:bg-black/[0.04] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin text-[#F44708]" aria-hidden="true" />}
                {loadingMore
                  ? "Loading…"
                  : `Load more (${videos.length} of ${totalVideos.toLocaleString()})`}
              </button>
            </div>
          )}
        </main>
      ) : (
        <main id="main-content" className="flex-1 space-y-8 pb-16">
          {featured.length > 0 && <HeroSpotlight videos={featured} />}

          <QuickPicksRow videos={videos} />

          {selectedGenre ? (
            <section className="mx-auto max-w-[1400px] space-y-5 px-5 sm:px-8">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-semibold tracking-tight text-[#16131A]">
                  {selectedGenre}
                </h2>
                <span className="text-sm tabular-nums text-[#5E5A66]">
                  {genreFiltered.length} {genreFiltered.length === 1 ? "title" : "titles"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {genreFiltered.map((video, idx) => (
                  <PosterCard
                    key={video.id}
                    video={video}
                    fluid
                    eager={idx < 6}
                    progressPercent={progressMap[video.id]}
                  />
                ))}
              </div>
            </section>
          ) : (
            <div className="space-y-8">
              {continueWatching.length > 0 && (
                <VideoRow
                  title="Continue Watching"
                  videos={continueWatching}
                  getHref={(video) => `/watch/${video.id}`}
                  getProgress={(video) => progressMap[video.id]}
                  eagerCount={4}
                />
              )}

              <VideoRow
                title="Recently Added"
                videos={videos.slice(0, ROW_CAP)}
                getProgress={(video) => progressMap[video.id]}
                eagerCount={5}
                viewAllHref={
                  category === "movies"
                    ? "/browse?kind=movies"
                    : category === "shows"
                      ? "/browse?kind=shows"
                      : "/browse"
                }
              />

              {category === "all" && (
                <>
                  <VideoRow
                    title="Movies"
                    videos={movies.slice(0, ROW_CAP)}
                    getProgress={(video) => progressMap[video.id]}
                    viewAllHref="/browse?kind=movies"
                  />
                  <VideoRow
                    title="TV Shows"
                    videos={shows.slice(0, ROW_CAP)}
                    getProgress={(video) => progressMap[video.id]}
                    viewAllHref="/browse?kind=shows"
                  />
                  {genreGroups.map(([genre, items]) => (
                    <VideoRow
                      key={genre}
                      title={genre}
                      videos={items.slice(0, ROW_CAP)}
                      getProgress={(video) => progressMap[video.id]}
                    />
                  ))}
                </>
              )}

              {(category === "movies" || category === "shows") &&
                genreGroups.map(([genre, items]) => (
                  <VideoRow
                    key={genre}
                    title={genre}
                    videos={items.slice(0, ROW_CAP)}
                    getProgress={(video) => progressMap[video.id]}
                  />
                ))}

              {/* Browse All Titles Section */}
              <section
                aria-label="All titles"
                className="mx-auto max-w-[1320px] space-y-4 px-4 sm:px-6 lg:px-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_4px_20px_rgba(22,19,26,0.04)] sm:p-6">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F44708]/10 text-[#F44708]">
                      <LayoutGrid className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#16131A] sm:text-lg">
                        Full Catalog ({totalVideos.toLocaleString()})
                      </h2>
                      <p className="text-xs text-[#5E5A66] sm:text-[13px]">
                        Browse all movies and shows page by page with filters.
                      </p>
                    </div>
                  </div>

                  <Link
                    href={
                      category === "movies"
                        ? "/browse?kind=movies"
                        : category === "shows"
                          ? "/browse?kind=shows"
                          : "/browse"
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-[#16131A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#F44708] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
                  >
                    <span>View all</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </section>
            </div>
          )}
        </main>
      )}

      <Footer />
    </AppShell>
  );
}
