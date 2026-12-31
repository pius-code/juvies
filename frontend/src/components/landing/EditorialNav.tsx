"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { EASE_IMMEDIATE, PillCta } from "./MotionPrimitives";

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

export const LANDING_NAV_ITEMS: NavItem[] = [
  { id: "architecture", label: "Architecture", href: "#architecture" },
  { id: "how-it-works", label: "How it works", href: "#how-it-works" },
  { id: "ai-prompt", label: "AI Setup", href: "#ai-prompt" },
  { id: "hosting", label: "Hosting", href: "#hosting" },
];

export function EditorialNav({
  mobileOpen,
  onToggleMobile,
}: {
  mobileOpen: boolean;
  onToggleMobile: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("architecture");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sections = LANDING_NAV_ITEMS.map((item) =>
      document.getElementById(item.id)
    ).filter(Boolean) as HTMLElement[];

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0.01 }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const pillTarget = hoveredId ?? activeId;

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ease-[cubic-bezier(0,0,0.5,1)] ${
        scrolled
          ? "border-b border-white/60 bg-[#F6F5F2]/72 shadow-[0_6px_24px_-12px_rgba(18,22,40,0.1)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-[clamp(16px,4vw,48px)] sm:h-20">
        {/* Left: Minimal Wordmark with warm vermilion superscript */}
        <Link
          href="/"
          className="group inline-flex items-baseline gap-0.5 text-[20px] font-semibold tracking-[-0.03em] text-[#0E0E0E]"
        >
          <span>Juvies</span>
          <span
            aria-hidden="true"
            className="text-[14px] font-normal text-[#FF6B3D] transition-transform duration-300 ease-[cubic-bezier(0,0,0.5,1)] group-hover:-translate-y-0.5"
          >
            °
          </span>
        </Link>

        {/* Center: Liquid Glass Nav Capsule with shared-layout sliding highlight (no colored dots) */}
        <nav
          aria-label="Primary"
          onMouseLeave={() => setHoveredId(null)}
          className="ed-glass-pill hidden items-center gap-1 rounded-full border border-white/80 bg-white/65 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgba(14,14,14,0.06),0_8px_24px_-10px_rgba(20,24,42,0.12)] backdrop-blur-xl md:flex"
        >
          {LANDING_NAV_ITEMS.map((item) => {
            const isHighlighted = pillTarget === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onMouseEnter={() => setHoveredId(item.id)}
                onClick={() => setActiveId(item.id)}
                className={`relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                  isHighlighted ? "text-[#0E0E0E]" : "text-[#4A4A48] hover:text-[#0E0E0E]"
                }`}
              >
                {isHighlighted && (
                  <motion.span
                    layoutId="ed-nav-pill"
                    transition={{ duration: 0.28, ease: EASE_IMMEDIATE }}
                    className="absolute inset-0 -z-10 rounded-full bg-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_2px_10px_-2px_rgba(18,22,40,0.12)] ring-1 ring-black/[0.05]"
                  />
                )}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Right: Primary black pill CTA + Mobile clip-path menu toggle */}
        <div className="flex items-center gap-3">
          <PillCta
            href="/app"
            variant="primary"
            icon="external"
            className="hidden !px-5 !py-2.5 !text-[13px] sm:inline-flex"
          >
            Open the app
          </PillCta>

          <button
            type="button"
            onClick={onToggleMobile}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="ed-glass-pill inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white/75 text-[#0E0E0E] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgba(14,14,14,0.08)] backdrop-blur-xl transition-colors hover:bg-white md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * Principle 3 (Pius_frontend_design):
 * Underlying right-side navigation exposed when the main page shell
 * shifts left with clip-path inset(...) on mobile.
 */
export function ClipPathMobileDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <aside
      aria-label="Mobile navigation"
      aria-hidden={!open}
      className={`fixed inset-0 z-30 flex flex-col justify-between px-6 py-10 text-[#F6F5F2] transition-opacity duration-300 md:hidden ${
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
      style={{
        background:
          "radial-gradient(circle at 85% 15%, rgba(255,107,61,0.28) 0%, transparent 45%), radial-gradient(circle at 75% 85%, rgba(99,134,255,0.26) 0%, transparent 50%), #0E111D",
      }}
    >
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onClose}
          tabIndex={open ? 0 : -1}
          aria-label="Close navigation menu"
          className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Tap-to-close hit zone on left behind clipped page shell */}
      {open && (
        <button
          type="button"
          aria-label="Dismiss navigation"
          onClick={onClose}
          className="fixed inset-y-0 left-0 w-[42%] cursor-default bg-transparent"
        />
      )}

      <nav className="ml-auto flex w-[58%] flex-col gap-5 text-right">
        <p className="font-meta text-[11px] text-white/45">Navigate</p>
        {LANDING_NAV_ITEMS.map((item, idx) => (
          <a
            key={item.id}
            href={item.href}
            tabIndex={open ? 0 : -1}
            onClick={onClose}
            style={{ ["--i" as string]: idx }}
            className={`ed-stagger-link font-editorial text-3xl text-white/90 hover:text-white ${
              open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            {item.label}
          </a>
        ))}
        <Link
          href="/app"
          tabIndex={open ? 0 : -1}
          onClick={onClose}
          style={{ ["--i" as string]: LANDING_NAV_ITEMS.length }}
          className={`ed-stagger-link mt-4 inline-flex items-center justify-end gap-2 text-sm font-medium text-[#FF6B3D] ${
            open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <span>Open Web App ↗</span>
        </Link>
      </nav>

      <div className="ml-auto w-[58%] text-right">
        <p className="font-meta text-[10px] text-white/40">
          Open-source · Educational only
        </p>
      </div>
    </aside>
  );
}
