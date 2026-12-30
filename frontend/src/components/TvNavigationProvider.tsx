"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

declare global {
  interface Window {
    tizen?: {
      tvinputdevice?: {
        registerKey?: (keyName: string) => void;
      };
      application?: {
        getCurrentApplication?: () => {
          exit?: () => void;
        };
      };
    };
  }
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const TIZEN_MEDIA_KEYS = [
  "MediaPlayPause",
  "MediaPlay",
  "MediaPause",
  "MediaStop",
  "MediaFastForward",
  "MediaRewind",
];

function isTizenOrTv(): boolean {
  if (typeof window === "undefined") return false;
  if (window.tizen) return true;
  const ua = navigator.userAgent || "";
  if (/Tizen|SMART-TV|SmartTV|SamsungBrowser/i.test(ua)) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tv") === "1") return true;
  } catch {
    // ignore
  }
  return false;
}

function getVisibleFocusables(): HTMLElement[] {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return nodes.filter((el) => {
    if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function findNextFocusable(
  current: HTMLElement,
  direction: "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight"
): HTMLElement | null {
  const candidates = getVisibleFocusables().filter((el) => el !== current);
  if (candidates.length === 0) return null;

  const curRect = current.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = cx - curCx;
    const dy = cy - curCy;

    let primary = 0;
    let secondary = 0;

    if (direction === "ArrowRight") {
      if (dx <= 4) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === "ArrowLeft") {
      if (dx >= -4) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === "ArrowDown") {
      if (dy <= 4) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (direction === "ArrowUp") {
      if (dy >= -4) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    // Weight perpendicular misalignment more heavily so D-pad stays in rows/columns
    const score = primary + secondary * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function TvNavigationProvider() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const tv = isTizenOrTv();
    if (tv) {
      document.documentElement.classList.add("tv-mode");
    }

    // Register Samsung Tizen remote media keys if running inside a Tizen Web App
    if (window.tizen?.tvinputdevice?.registerKey) {
      for (const key of TIZEN_MEDIA_KEYS) {
        try {
          window.tizen.tvinputdevice.registerKey(key);
        } catch {
          // Ignore unsupported keys on older TV models
        }
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;
      const isTextInput =
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.isContentEditable);

      // Tizen Return key (keyCode 10009) or browser Back
      if (e.keyCode === 10009 || e.key === "XF86Back") {
        e.preventDefault();
        if (pathname === "/") {
          window.tizen?.application?.getCurrentApplication?.()?.exit?.();
        } else {
          router.back();
        }
        return;
      }

      if (
        e.key !== "ArrowUp" &&
        e.key !== "ArrowDown" &&
        e.key !== "ArrowLeft" &&
        e.key !== "ArrowRight"
      ) {
        return;
      }

      // Let the video player handle Left/Right seeking on /watch pages
      if (
        pathname.startsWith("/watch/") &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        (!active || active.tagName === "BODY" || active.tagName === "VIDEO")
      ) {
        return;
      }

      // Inside a text input, let Left/Right move the cursor, but allow Up/Down to escape
      if (isTextInput && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        return;
      }

      // On range sliders (like video scrubber/volume), let Left/Right adjust the slider
      if (
        active?.tagName === "INPUT" &&
        (active as HTMLInputElement).type === "range" &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight")
      ) {
        return;
      }

      e.preventDefault();

      // If nothing is focused yet, focus the first visible focusable element
      if (!active || active === document.body) {
        const first = getVisibleFocusables()[0];
        if (first) {
          first.focus({ preventScroll: false });
          first.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
        return;
      }

      const next = findNextFocusable(active, e.key);
      if (next) {
        next.focus({ preventScroll: false });
        next.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, router]);

  return null;
}
