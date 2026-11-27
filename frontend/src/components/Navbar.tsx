"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Search, X } from "lucide-react";

export type CategoryFilter = "all" | "movies" | "shows";

interface NavbarProps {
  category?: CategoryFilter;
  onCategoryChange?: (cat: CategoryFilter) => void;
  search?: string;
  onSearchChange?: (value: string) => void;
}

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "movies", label: "Movies" },
  { id: "shows", label: "Shows" },
];

export function Navbar({
  category = "all",
  onCategoryChange,
  search,
  onSearchChange,
}: NavbarProps) {
  const router = useRouter();
  const [localSearch, setLocalSearch] = useState(search ?? "");
  const [searchOpen, setSearchOpen] = useState(Boolean(search));

  const searchValue = search !== undefined ? search : localSearch;
  const isSearchExpanded = searchOpen || searchValue.length > 0;

  const handleCategoryClick = (id: CategoryFilter) => {
    if (onCategoryChange) {
      onCategoryChange(id);
      return;
    }
    const qs = new URLSearchParams();
    if (id !== "all") qs.set("category", id);
    if (searchValue.trim()) qs.set("q", searchValue.trim());
    const query = qs.toString();
    router.push(query ? `/?${query}` : "/");
  };

  const handleSearchInput = (value: string) => {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearch(value);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSearchChange) {
      const qs = new URLSearchParams();
      if (category !== "all") qs.set("category", category);
      if (searchValue.trim()) qs.set("q", searchValue.trim());
      const query = qs.toString();
      router.push(query ? `/?${query}` : "/");
    }
  };

  const handleBrandClick = () => {
    if (onCategoryChange && onSearchChange) {
      onCategoryChange("all");
      onSearchChange("");
      setSearchOpen(false);
    } else {
      router.push("/");
    }
  };

  return (
    <header className="pointer-events-none sticky top-0 z-40 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[740px] flex-col items-center gap-2">
        <nav
          aria-label="Primary navigation"
          className="glass animate-nav-in pointer-events-auto flex h-14 w-full items-center justify-between gap-3 rounded-full px-3 shadow-[0_4px_24px_rgba(0,0,0,0.35)] sm:px-4"
        >
          {/* Brand */}
          <button
            type="button"
            onClick={handleBrandClick}
            className="flex shrink-0 items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-left transition-opacity duration-200 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#F44708] to-[#A10702] text-white shadow-[0_0_16px_rgba(244,71,8,0.4)]">
              <Play className="h-3.5 w-3.5 fill-current pl-0.5" aria-hidden="true" />
            </span>
            <span
              translate="no"
              className="font-display text-[17px] font-bold tracking-tight text-[#F0F0F5]"
            >
              Juvies
            </span>
          </button>

          {/* Category tabs */}
          {!isSearchExpanded && (
            <div
              role="tablist"
              aria-label="Filter catalog"
              className="hidden items-center gap-6 sm:flex"
            >
              {CATEGORIES.map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => handleCategoryClick(item.id)}
                    className={`relative rounded-full px-1 py-1.5 text-[14px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                      active
                        ? "text-[#F0F0F5]"
                        : "text-[#9B9BAF] hover:text-[#F0F0F5]"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#F44708] shadow-[0_0_8px_rgba(244,71,8,0.8)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Search */}
          <div className="flex items-center gap-2">
            {isSearchExpanded ? (
              <form onSubmit={handleSearchSubmit} className="relative hidden items-center sm:flex">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B9BAF]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  name="search"
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  value={searchValue}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  placeholder="Search titles or genres…"
                  aria-label="Search videos"
                  className="h-9 w-64 rounded-full border border-white/[0.1] bg-white/[0.07] pl-9 pr-9 text-[14px] text-[#F0F0F5] placeholder:text-[#5E5E72] transition-[width,border-color,background-color] duration-200 focus:w-80 focus:border-[#F44708]/50 focus:bg-white/[0.1] focus-visible:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    handleSearchInput("");
                    setSearchOpen(false);
                  }}
                  aria-label="Close search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-[#9B9BAF] transition-colors hover:text-[#F0F0F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
                className="hidden h-9 w-9 items-center justify-center rounded-full bg-white/[0.07] text-[#9B9BAF] transition-colors duration-200 hover:bg-white/[0.12] hover:text-[#F0F0F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] sm:flex"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {/* Mobile search toggle */}
            <button
              type="button"
              onClick={() => {
                if (isSearchExpanded) {
                  handleSearchInput("");
                  setSearchOpen(false);
                } else {
                  setSearchOpen(true);
                }
              }}
              aria-label={isSearchExpanded ? "Close search" : "Open search"}
              aria-expanded={isSearchExpanded}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.07] text-[#9B9BAF] transition-colors duration-200 hover:bg-white/[0.12] hover:text-[#F0F0F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] sm:hidden"
            >
              {isSearchExpanded ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile category tray */}
        <div className="glass pointer-events-auto flex w-full flex-col gap-2 rounded-3xl px-4 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:hidden">
          {isSearchExpanded && (
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B9BAF]"
                aria-hidden="true"
              />
              <input
                type="search"
                name="mobile-search"
                autoComplete="off"
                spellCheck={false}
                autoFocus
                value={searchValue}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search titles or genres…"
                aria-label="Search videos"
                className="h-9 w-full rounded-full border border-white/[0.1] bg-white/[0.07] pl-9 pr-9 text-sm text-[#F0F0F5] placeholder:text-[#5E5E72] focus:border-[#F44708]/50 focus:bg-white/[0.1] focus-visible:outline-none"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => handleSearchInput("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-[#9B9BAF] hover:text-[#F0F0F5]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </form>
          )}

          <div
            role="tablist"
            aria-label="Filter catalog"
            className="no-scrollbar flex items-center justify-around gap-3 overflow-x-auto"
          >
            {CATEGORIES.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => handleCategoryClick(item.id)}
                  className={`relative shrink-0 rounded-full px-3 py-1 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708] ${
                    active
                      ? "bg-[#F44708]/15 text-[#F0F0F5]"
                      : "text-[#9B9BAF] hover:text-[#F0F0F5]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
