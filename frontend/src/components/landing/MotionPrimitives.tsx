"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import Lenis from "lenis";
import { ArrowRight, ArrowUpRight, Copy } from "lucide-react";

export const EASE_QUINT = [0.22, 1, 0.36, 1] as const;
export const EASE_IMMEDIATE = [0, 0, 0.5, 1] as const;

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [prefersReducedMotion]);

  return <>{children}</>;
}

export function MaskedLine({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <span className={`block overflow-hidden pb-[0.06em] ${className}`}>
      <motion.span
        className="block"
        initial={prefersReducedMotion ? { opacity: 0 } : { y: "110%", opacity: 0.01 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { y: "0%", opacity: 1 }}
        transition={{
          duration: prefersReducedMotion ? 0.25 : 0.9,
          delay,
          ease: EASE_QUINT,
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export function EditorialReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 24, filter: "blur(6px)" }
      }
      whileInView={
        prefersReducedMotion
          ? { opacity: 1 }
          : { opacity: 1, y: 0, filter: "blur(0px)" }
      }
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: prefersReducedMotion ? 0.25 : 0.65,
        delay,
        ease: EASE_QUINT,
      }}
    >
      {children}
    </motion.div>
  );
}

interface PillCtaProps {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "light" | "ghostLight";
  icon?: "arrow" | "external" | "play";
  external?: boolean;
  className?: string;
}

export function PillCta({
  href,
  children,
  variant = "primary",
  icon = "arrow",
  external = false,
  className = "",
}: PillCtaProps) {
  const baseStyles =
    "group inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-[14px] font-medium tracking-[-0.01em] transition-all duration-200 ease-[cubic-bezier(0,0,0.5,1)] active:scale-[0.98] select-none";

  const variants = {
    primary:
      "bg-[#0E0E0E] text-[#F6F5F2] hover:bg-[#1B1D26] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_26px_-10px_rgba(14,14,14,0.42)]",
    secondary:
      "ed-glass-pill border border-white/80 bg-white/70 text-[#0E0E0E] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgba(14,14,14,0.08),0_8px_24px_-10px_rgba(20,24,42,0.12)] hover:bg-white/90",
    light:
      "bg-white/95 text-[#0E0E0E] hover:bg-white shadow-[inset_0_1px_0_rgba(255,255,255,1),0_10px_28px_-8px_rgba(8,12,24,0.35)]",
    ghostLight:
      "ed-glass-photo border border-white/30 bg-white/15 text-white backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] hover:bg-white/25",
  };

  const ArrowIcon = icon === "external" ? ArrowUpRight : ArrowRight;

  const inner = (
    <>
      {icon === "play" && (
        <span
          aria-hidden="true"
          className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0E0E0E] text-white transition-transform duration-200 ease-[cubic-bezier(0,0,0.5,1)] group-hover:scale-105"
        >
          <svg viewBox="0 0 12 12" fill="currentColor" className="h-2.5 w-2.5 translate-x-[0.5px]">
            <path d="M3 2.2v7.6L9.8 6 3 2.2z" />
          </svg>
        </span>
      )}
      <span>{children}</span>
      {icon !== "play" && (
        <span
          aria-hidden="true"
          className="relative inline-flex h-4 w-4 overflow-hidden"
        >
          <ArrowIcon className="h-4 w-4 transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-5" />
          <ArrowIcon className="absolute inset-0 h-4 w-4 -translate-x-5 transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0" />
        </span>
      )}
    </>
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={`${baseStyles} ${variants[variant]} ${className}`}
      >
        {inner}
      </a>
    );
  }

  if (href.startsWith("#")) {
    return (
      <a href={href} className={`${baseStyles} ${variants[variant]} ${className}`}>
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} className={`${baseStyles} ${variants[variant]} ${className}`}>
      {inner}
    </Link>
  );
}

/**
 * Principle 2 (Pius_frontend_design):
 * Cross-blur icon swap + SVG stroke-dashoffset morphing checkmark + ambient edge pulse.
 */
export function MorphCopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "subtle",
  className = "",
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: "subtle" | "ink" | "monoPill";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback ignored
    }
  };

  const styles = {
    subtle:
      "ed-glass-pill inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#0E0E0E] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgba(14,14,14,0.08)] hover:bg-white/95",
    ink:
      "inline-flex items-center gap-2.5 rounded-full bg-[#0E0E0E] px-5 py-3 text-[13px] font-medium text-[#F6F5F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_-8px_rgba(14,14,14,0.35)] hover:bg-[#1B1D26]",
    monoPill:
      "ed-glass-pill inline-flex max-w-full min-w-0 items-center gap-2.5 rounded-full border border-white/80 bg-white/75 px-4 py-2 font-mono text-[11px] sm:text-[12px] text-[#4A4A48] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgba(14,14,14,0.08)] hover:text-[#0E0E0E]",
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className={`transition-all duration-200 ease-[cubic-bezier(0,0,0.5,1)] active:scale-[0.98] ${
        styles[variant]
      } ${copied ? "ed-edge-active ed-check-complete" : ""} ${className}`}
    >
      {variant === "monoPill" && (
        <span className="text-[#FF6B3D]" aria-hidden="true">
          $
        </span>
      )}
      <span className="truncate">{copied ? copiedLabel : label}</span>
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.svg
              key="check"
              viewBox="0 0 16 16"
              fill="none"
              className="h-3.5 w-3.5 text-[#FF6B3D]"
              initial={{ opacity: 0, filter: "blur(4px)", scale: 0.85 }}
              animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
              exit={{ opacity: 0, filter: "blur(4px)", scale: 0.85 }}
              transition={{ duration: 0.2, ease: EASE_IMMEDIATE }}
              aria-hidden="true"
            >
              <motion.path
                d="M3.2 8.4L6.4 11.6L12.8 4.8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.3, ease: EASE_IMMEDIATE }}
              />
            </motion.svg>
          ) : (
            <motion.span
              key="copy"
              initial={{ opacity: 0, filter: "blur(4px)", scale: 0.85 }}
              animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
              exit={{ opacity: 0, filter: "blur(4px)", scale: 0.85 }}
              transition={{ duration: 0.2, ease: EASE_IMMEDIATE }}
              className="inline-flex"
            >
              <Copy className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </button>
  );
}

/**
 * Principle 2 (Pius_frontend_design):
 * Vertical odometer roll with subtle motion blur for changing digits.
 */
export function OdometerNumber({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <span className={`inline-flex overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block tabular-nums"
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { y: "70%", opacity: 0, filter: "blur(3px)" }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { y: "0%", opacity: 1, filter: "blur(0px)" }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { y: "-70%", opacity: 0, filter: "blur(3px)" }
          }
          transition={{ duration: 0.32, ease: EASE_IMMEDIATE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function CountUpMetric({
  target,
  prefix = "",
  suffix = "",
}: {
  target: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView || prefersReducedMotion || target === 0) return;

    const duration = 900;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(Math.round(eased * target));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isInView, target, prefersReducedMotion]);

  const shown = !isInView || prefersReducedMotion || target === 0 ? target : display;

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {shown}
      {suffix}
    </span>
  );
}
