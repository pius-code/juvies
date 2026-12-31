"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Compass,
  Film,
  Flag,
  Home,
  LayoutGrid,
  Menu,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Tag,
  Tv,
  X,
} from "lucide-react";
import { getPosterSrc } from "@/lib/api";
import type { CategoryFilter } from "@/components/Navbar";
import type { VideoItem } from "@/types/video";

interface AppShellProps {
  category: CategoryFilter;
  activePage?: "catalog" | "browse";
  onCategoryChange?: (cat: CategoryFilter) => void;
  search?: string;
  onSearchChange?: (val: string) => void;
  genres?: string[];
  selectedGenre?: string | null;
  onGenreSelect?: (genre: string | null) => void;
  continueWatching?: VideoItem[];
  totalTitles?: number;
  onSurpriseMe?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: CategoryFilter; label: string; icon: typeof Home }[] = [
  { id: "all", label: "Home", icon: Home },
  { id: "movies", label: "Movies", icon: Film },
  { id: "shows", label: "Shows", icon: Tv },
];

export function AppShell({
  category,
  activePage = "catalog",
  onCategoryChange,
  search,
  onSearchChange,
  genres = [],
  selectedGenre = null,
  onGenreSelect,
  continueWatching = [],
  onSurpriseMe,
  children,
}: AppShellProps) {
  const router = useRouter();
  const [localSearch, setLocalSearch] = useState(search ?? "");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [genresOpen, setGenresOpen] = useState(true);
  const [resumeOpen, setResumeOpen] = useState(true);

  const searchValue = search !== undefined ? search : localSearch;
  const visibleGenres = genres.slice(0, 8);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const handleHomeClick = (e?: React.MouseEvent) => {
    setMobileOpen(false);
    onGenreSelect?.(null);
    onSearchChange?.("");
    setLocalSearch("");

    if (activePage !== "catalog") {
      router.push("/app");
      return;
    }

    if (e) e.preventDefault();
    onCategoryChange?.("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCategory = (id: CategoryFilter) => {
    if (id === "all") {
      handleHomeClick();
      return;
    }

    onGenreSelect?.(null);
    setMobileOpen(false);
    if (onCategoryChange) {
      onCategoryChange(id);
      return;
    }
    const qs = new URLSearchParams();
    qs.set("category", id);
    if (searchValue.trim()) qs.set("q", searchValue.trim());
    const q = qs.toString();
    router.push(q ? `/?${q}` : "/");
  };

  const handleGenrePick = (genre: string | null) => {
    onGenreSelect?.(genre);
    setMobileOpen(false);
  };

  const handleSearch = (val: string) => {
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setLocalSearch(val);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSearchChange) {
      const qs = new URLSearchParams();
      if (category !== "all") qs.set("category", category);
      if (searchValue.trim()) qs.set("q", searchValue.trim());
      const q = qs.toString();
      router.push(q ? `/?${q}` : "/");
    }
  };

  const renderExpandedMenu = (isDrawer: boolean) => (
    <div className="flex h-full flex-col justify-between gap-4 overflow-y-auto no-scrollbar p-4">
      <div className="space-y-5">
        {/* Menu Header */}
        <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
          <Link
            href="/"
            onClick={() => {
              onCategoryChange?.("all");
              onGenreSelect?.(null);
              onSearchChange?.("");
              setMobileOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F44708] text-white shadow-[0_4px_12px_rgba(244,71,8,0.3)]">
              <Play className="h-3.5 w-3.5 fill-current pl-0.5" aria-hidden="true" />
            </span>
            <span
              translate="no"
              className="font-display text-[17px] font-bold tracking-tight text-[#16131A]"
            >
              Juvies
            </span>
          </Link>

          {isDrawer ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.04] text-[#5E5A66] transition-colors hover:bg-black/[0.08] hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.04] text-[#5E5A66] transition-colors hover:bg-black/[0.08] hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Primary Library Navigation */}
        <nav aria-label="Main menu" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isHome = item.id === "all";
            const active =
              activePage === "browse"
                ? !isHome && category === item.id && !selectedGenre
                : isHome
                  ? category === "all" && !selectedGenre && !searchValue.trim()
                  : category === item.id && !selectedGenre;

            const content = (
              <>
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? "text-[#FAA613]" : ""}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="ml-auto h-1.5 w-1.5 rounded-full bg-[#F44708]"
                  />
                )}
              </>
            );

            const className = `flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
              active
                ? "bg-[#16131A] text-white shadow-[0_6px_16px_rgba(22,19,26,0.16)]"
                : "text-[#5E5A66] hover:bg-black/[0.04] hover:text-[#16131A]"
            }`;

            if (isHome) {
              return (
                <Link
                  key={item.id}
                  href="/"
                  onClick={handleHomeClick}
                  className={className}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleCategory(item.id)}
                className={className}
              >
                {content}
              </button>
            );
          })}

          <Link
            href="/browse"
            onClick={() => setMobileOpen(false)}
            className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
              activePage === "browse" && category === "all" && !selectedGenre
                ? "bg-[#16131A] text-white shadow-[0_6px_16px_rgba(22,19,26,0.16)]"
                : "text-[#5E5A66] hover:bg-black/[0.04] hover:text-[#16131A]"
            }`}
          >
            <LayoutGrid
              className={`h-4 w-4 shrink-0 ${
                activePage === "browse" && category === "all" && !selectedGenre
                  ? "text-[#FAA613]"
                  : ""
              }`}
              aria-hidden="true"
            />
            <span className="truncate">Browse All</span>
          </Link>
        </nav>

        {/* Expandable Genres Tree Group */}
        {visibleGenres.length > 0 && (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setGenresOpen((prev) => !prev)}
              aria-expanded={genresOpen}
              className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                selectedGenre
                  ? "bg-[#16131A] text-white shadow-[0_6px_16px_rgba(22,19,26,0.16)]"
                  : "text-[#5E5A66] hover:bg-black/[0.04] hover:text-[#16131A]"
              }`}
            >
              <Compass
                className={`h-4 w-4 shrink-0 ${selectedGenre ? "text-[#FAA613]" : ""}`}
                aria-hidden="true"
              />
              <span>Genres</span>
              <span
                className={`ml-auto inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums ${
                  selectedGenre ? "text-white/80" : "text-[#8A8694]"
                }`}
              >
                <span>{visibleGenres.length}</span>
                {genresOpen ? (
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
            </button>

            {genresOpen && (
              <div className="relative ml-5 space-y-1 border-l border-black/[0.1] pl-3.5 py-0.5">
                {visibleGenres.map((genre) => {
                  const active = selectedGenre === genre;
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => handleGenrePick(active ? null : genre)}
                      aria-pressed={active}
                      className={`group relative flex w-full items-center gap-2.5 rounded-full px-3 py-1.5 text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                        active
                          ? "bg-white font-semibold text-[#16131A] shadow-[0_3px_12px_rgba(22,19,26,0.08)] ring-1 ring-black/[0.05]"
                          : "font-medium text-[#5E5A66] hover:bg-white/60 hover:text-[#16131A]"
                      }`}
                    >
                      {/* Connector dot on the vertical tree line */}
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[17px] top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full transition-colors ${
                          active
                            ? "bg-[#F44708] ring-2 ring-[#F44708]/25"
                            : "bg-black/20 group-hover:bg-[#16131A]/40"
                        }`}
                      />
                      <Tag
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? "text-[#F44708]" : "text-[#8A8694]"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{genre}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Continue Watching Tree Section */}
        {continueWatching.length > 0 && (
          <div className="space-y-2 border-t border-black/[0.06] pt-4">
            <button
              type="button"
              onClick={() => setResumeOpen((prev) => !prev)}
              aria-expanded={resumeOpen}
              className="flex w-full items-center justify-between px-2 text-[12px] font-semibold text-[#5E5A66] hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] rounded-lg py-0.5"
            >
              <span>Continue watching ({Math.min(3, continueWatching.length)})</span>
              {resumeOpen ? (
                <Minus className="h-3.5 w-3.5 text-[#8A8694]" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5 text-[#8A8694]" aria-hidden="true" />
              )}
            </button>

            {resumeOpen && (
              <div className="space-y-1.5">
                {continueWatching.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    href={`/watch/${item.id}`}
                    onClick={() => setMobileOpen(false)}
                    className="group flex items-center gap-2.5 rounded-2xl p-1.5 transition-all duration-150 hover:bg-white hover:shadow-[0_2px_10px_rgba(22,19,26,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
                  >
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-[#ECECEF]">
                      <Image
                        src={getPosterSrc(item)}
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-[#16131A]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-[#8A8694]">
                        {item.episode_count && item.episode_count > 1
                          ? `${item.episode_count} ep`
                          : item.release_year ?? "Resume"}
                      </p>
                    </div>
                    <Play
                      className="h-3.5 w-3.5 shrink-0 fill-current text-[#8A8694] transition-colors group-hover:text-[#F44708]"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Utility Actions */}
      <div className="space-y-1 border-t border-black/[0.06] pt-3">
        {onSurpriseMe && (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSurpriseMe();
            }}
            className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-[13px] font-medium text-[#5E5A66] transition-colors hover:bg-[#F44708]/10 hover:text-[#F44708] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-[#FAA613]" aria-hidden="true" />
            <span>Surprise Me</span>
          </button>
        )}

        <Link
          href="/report"
          onClick={() => setMobileOpen(false)}
          className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-[13px] font-medium text-[#5E5A66] transition-colors hover:bg-black/[0.04] hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
        >
          <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Report Content</span>
        </Link>
      </div>
    </div>
  );

  const renderCollapsedRail = () => (
    <div className="flex h-full flex-col items-center justify-between py-4 px-2">
      <div className="flex flex-col items-center gap-3">
        {/* Brand Icon */}
        <Link
          href="/"
          onClick={() => {
            onCategoryChange?.("all");
            onGenreSelect?.(null);
            onSearchChange?.("");
          }}
          title="Juvies Home"
          aria-label="Juvies Home"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F44708] text-white shadow-[0_4px_12px_rgba(244,71,8,0.3)] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
        >
          <Play className="h-4 w-4 fill-current pl-0.5" aria-hidden="true" />
        </Link>

        {/* Expand Toggle */}
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.04] text-[#5E5A66] transition-colors hover:bg-black/[0.08] hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
        >
          <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="h-px w-6 bg-black/[0.08]" aria-hidden="true" />

        {/* Slim Icon Nav */}
        <nav aria-label="Main menu" className="flex flex-col items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isHome = item.id === "all";
            const active =
              activePage === "browse"
                ? !isHome && category === item.id && !selectedGenre
                : isHome
                  ? category === "all" && !selectedGenre && !searchValue.trim()
                  : category === item.id && !selectedGenre;

            const content = (
              <>
                <Icon className="h-4 w-4" aria-hidden="true" />
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 top-1.5 h-2 w-2 rounded-full bg-[#F44708] ring-2 ring-[#FAFAFA]"
                  />
                )}
              </>
            );

            const className = `relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
              active
                ? "bg-[#16131A] text-[#FAA613] shadow-[0_4px_12px_rgba(22,19,26,0.18)]"
                : "text-[#5E5A66] hover:bg-black/[0.05] hover:text-[#16131A]"
            }`;

            if (isHome) {
              return (
                <Link
                  key={item.id}
                  href="/"
                  onClick={handleHomeClick}
                  title={item.label}
                  aria-label={item.label}
                  className={className}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleCategory(item.id)}
                title={item.label}
                aria-label={item.label}
                className={className}
              >
                {content}
              </button>
            );
          })}

          <Link
            href="/browse"
            title="Browse All"
            aria-label="Browse All"
            className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
              activePage === "browse" && category === "all" && !selectedGenre
                ? "bg-[#16131A] text-[#FAA613] shadow-[0_4px_12px_rgba(22,19,26,0.18)]"
                : "text-[#5E5A66] hover:bg-black/[0.05] hover:text-[#16131A]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </Link>

          {visibleGenres.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsCollapsed(false);
                  setGenresOpen(true);
                }}
                title="Browse Genres"
                aria-label="Browse Genres"
                className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                  selectedGenre
                    ? "bg-white text-[#F44708] shadow-[0_3px_10px_rgba(22,19,26,0.1)] ring-1 ring-black/[0.06]"
                    : "text-[#5E5A66] hover:bg-black/[0.05] hover:text-[#16131A]"
                }`}
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                {selectedGenre && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 top-1.5 h-2 w-2 rounded-full bg-[#F44708] ring-2 ring-[#FAFAFA]"
                  />
                )}
              </button>

              {/* Vertical connector line accent matching the reference rail */}
              <div className="my-1 flex flex-col items-center gap-1" aria-hidden="true">
                <span className="h-1 w-1 rounded-full bg-black/20" />
                <span className="h-10 w-px bg-black/[0.12]" />
                <span className="h-1 w-1 rounded-full bg-[#F44708]/60" />
              </div>
            </>
          )}
        </nav>
      </div>

      <div className="flex flex-col items-center gap-1.5">
        {onSurpriseMe && (
          <button
            type="button"
            onClick={onSurpriseMe}
            title="Surprise Me"
            aria-label="Surprise Me"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5E5A66] transition-colors hover:bg-[#F44708]/10 hover:text-[#F44708] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            <Shuffle className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <Link
          href="/report"
          title="Report Content"
          aria-label="Report Content"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#5E5A66] transition-colors hover:bg-black/[0.05] hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F5F7] text-[#16131A]">
      {/* Desktop Floating Collapsible Sidebar */}
      <aside
        aria-label="Library navigation"
        className={`sticky top-0 hidden h-screen shrink-0 p-3.5 transition-[width] duration-200 ease-out lg:block ${
          isCollapsed ? "w-[88px]" : "w-[272px]"
        }`}
      >
        <div className="h-full overflow-hidden rounded-[28px] border border-black/[0.06] bg-[#FAFAFA]/95 shadow-[0_8px_32px_rgba(22,19,26,0.06)] backdrop-blur-xl">
          {isCollapsed ? renderCollapsedRail() : renderExpandedMenu(false)}
        </div>
      </aside>

      {/* Mobile / Tablet Slide-Over Floating Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Library navigation"
            className="fixed inset-y-3 left-3 z-10 w-[280px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-[28px] border border-black/[0.08] bg-[#FAFAFA] shadow-[0_16px_48px_rgba(22,19,26,0.2)]"
          >
            {renderExpandedMenu(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="pointer-events-none sticky top-0 z-30 px-4 pt-3.5 sm:px-6 lg:px-8">
          <div className="pointer-events-auto mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2.5 rounded-3xl border border-black/[0.06] bg-[#F0F4FA]/95 px-3.5 py-2.5 shadow-[0_4px_20px_rgba(22,19,26,0.06)] backdrop-blur-xl sm:px-4">
            {/* Mobile / Tablet Drawer Trigger + Brand */}
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#16131A] shadow-xs ring-1 ring-black/[0.06] transition-colors hover:bg-black/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link
                href="/"
                className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F44708] text-white">
                  <Play className="h-3.5 w-3.5 fill-current pl-0.5" aria-hidden="true" />
                </span>
                <span translate="no" className="font-display hidden text-base font-bold text-[#16131A] sm:inline">
                  Juvies
                </span>
              </Link>
            </div>

            {/* Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="relative min-w-[140px] flex-1 sm:max-w-sm"
            >
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8694]"
                aria-hidden="true"
              />
              <input
                type="search"
                name="search"
                autoComplete="off"
                spellCheck={false}
                value={searchValue}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search titles or genres…"
                aria-label="Search videos"
                className="h-9 w-full rounded-full border border-black/[0.08] bg-white pl-10 pr-8 text-[13px] text-[#16131A] placeholder:text-[#8A8694] transition-colors duration-150 focus:border-[#F44708]/50 focus-visible:outline-none"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-[#8A8694] hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </form>

            {/* Quick Genre Pills (compact on desktop since sidebar also lists them; swipeable on mobile) */}
            <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto sm:w-auto sm:flex-1 sm:justify-end">
              <button
                type="button"
                onClick={() => handleGenrePick(null)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                  selectedGenre === null
                    ? "bg-[#16131A] text-white"
                    : "bg-white text-[#5E5A66] hover:bg-black/[0.05] hover:text-[#16131A]"
                }`}
              >
                All
              </button>

              {genres.slice(0, 5).map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => handleGenrePick(active ? null : genre)}
                    aria-pressed={active}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                      active
                        ? "bg-[#F44708] text-white"
                        : "bg-white text-[#5E5A66] hover:bg-black/[0.05] hover:text-[#16131A]"
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
