"use client";

import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Radio, Send, Tv, Waves } from "lucide-react";
import {
  EASE_IMMEDIATE,
  EASE_QUINT,
  MaskedLine,
  MorphCopyButton,
  PillCta,
} from "./MotionPrimitives";

const CLONE_CMD = "git clone https://github.com/pius-code/juvies.git";

export function EditorialHero() {
  const prefersReducedMotion = useReducedMotion();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24, mass: 0.4 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24, mass: 0.4 });

  // Multi-depth parallax transforms for orbiting hero cards
  const nearX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const nearY = useTransform(smoothY, [-1, 1], [-14, 14]);
  const midX = useTransform(smoothX, [-1, 1], [-11, 11]);
  const midY = useTransform(smoothY, [-1, 1], [-9, 9]);
  const farX = useTransform(smoothX, [-1, 1], [10, -10]);
  const farY = useTransform(smoothY, [-1, 1], [8, -8]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const floatAnimate = (yRange: number, duration: number, delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          y: [0, -yRange, 0, yRange * 0.65, 0],
          transition: {
            duration,
            delay,
            repeat: Infinity,
            ease: "easeInOut" as const,
          },
        };

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24"
    >
      {/* Sunlit Prismatic Atmospheric Light Field — gives Liquid Glass real color to refract */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-full overflow-hidden"
      >
        <div
          className="absolute top-[6%] left-[12%] h-[420px] w-[420px] rounded-full opacity-55 blur-[90px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,176,128,0.55) 0%, rgba(255,214,186,0.18) 55%, transparent 75%)",
          }}
        />
        <div
          className="absolute top-[14%] right-[10%] h-[460px] w-[460px] rounded-full opacity-55 blur-[95px]"
          style={{
            background:
              "radial-gradient(circle, rgba(138,186,255,0.52) 0%, rgba(196,181,253,0.24) 55%, transparent 75%)",
          }}
        />
        <div
          className="absolute bottom-[6%] left-1/2 h-[380px] w-[620px] -translate-x-1/2 rounded-full opacity-60 blur-[90px]"
          style={{
            background:
              "radial-gradient(ellipse, rgba(255,190,152,0.42) 0%, rgba(186,174,255,0.34) 45%, rgba(140,210,255,0.24) 70%, transparent 85%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-[clamp(16px,4vw,48px)]">
        {/* Rotating Circular Text Badge (Top-Right, Liquid Glass medallion) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE_QUINT }}
          className="ed-badge-wrap ed-glass-pill pointer-events-auto absolute top-6 right-[clamp(16px,4vw,48px)] hidden h-24 w-24 items-center justify-center rounded-full border border-white/80 bg-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_8px_24px_-10px_rgba(20,24,42,0.12)] backdrop-blur-xl lg:flex"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 120 120"
            className="ed-badge-spin h-full w-full text-[#4A4A48]"
          >
            <defs>
              <path
                id="juvies-circle-path"
                d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
              />
            </defs>
            <text
              fill="currentColor"
              fontSize="8.3"
              letterSpacing="2.4"
              className="font-mono uppercase"
            >
              <textPath href="#juvies-circle-path">
                OWN YOUR SCREEN · ZERO DOWNLOADS ·{" "}
              </textPath>
            </text>
          </svg>
          <span className="absolute text-base text-[#FF6B3D]">✦</span>
        </motion.div>

        {/* Centered Editorial Headline + Copy + CTAs (upright, no italics, no background pills/dots) */}
        <div className="mx-auto max-w-[780px] text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_QUINT }}
            className="font-meta mb-5 text-[#6A6A66]"
          >
            Open-source · Educational &amp; personal media only
          </motion.p>

          <h1 className="ed-display text-[#0E0E0E]">
            <MaskedLine delay={0.05}>Your private cinema</MaskedLine>
            <MaskedLine delay={0.13} className="font-normal">
              on a Samsung TV<span className="text-[#FF6B3D]">.</span>
            </MaskedLine>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease: EASE_QUINT }}
            className="ed-body-lg mx-auto mt-5 max-w-[54ch] text-[#4A4A48] sm:mt-6"
          >
            Forward personal videos to your Telegram bot and stream them straight
            to a 15 KB standalone Samsung Tizen app — controlled with your TV remote.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.38, ease: EASE_QUINT }}
            className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center"
          >
            <PillCta href="/app" variant="primary" icon="arrow">
              Open web preview
            </PillCta>
            <PillCta href="#ai-prompt" variant="secondary" icon="play">
              AI setup prompt
            </PillCta>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.46, ease: EASE_QUINT }}
            className="mt-5 flex justify-center"
          >
            <MorphCopyButton
              text={CLONE_CMD}
              label="git clone https://github.com/pius-code/juvies.git"
              copiedLabel="Copied git clone command"
              variant="monoPill"
              className="max-w-full"
            />
          </motion.div>
        </div>

        {/* Editorial Hero Stage: B&W Portrait + Liquid Glass Orbiting Cards + Hairline Connectors */}
        <div className="relative mx-auto mt-10 max-w-[1120px] sm:mt-14">
          {/* Desktop Curved SVG Connector Hairlines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1120 540"
            fill="none"
            className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
          >
            <motion.path
              d="M 128 190 C 138 330, 245 390, 360 365"
              stroke="rgba(14,14,14,0.14)"
              strokeWidth="1"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.1, delay: 0.65, ease: EASE_QUINT }}
            />
            <motion.path
              d="M 980 230 C 960 360, 860 405, 755 375"
              stroke="rgba(14,14,14,0.14)"
              strokeWidth="1"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.1, delay: 0.78, ease: EASE_QUINT }}
            />
          </svg>

          {/* Left Tilted Side Callout Card — Liquid Glass */}
          <motion.div
            style={{ x: farX, y: farY }}
            initial={{ opacity: 0, y: 24, rotate: -7 }}
            animate={{ opacity: 1, y: 0, rotate: -4 }}
            transition={{ duration: 0.75, delay: 0.55, ease: EASE_QUINT }}
            className="absolute top-6 left-2 z-20 hidden w-[210px] lg:block"
          >
            <motion.div
              animate={floatAnimate(6, 5.2, 0.2)}
              className="ed-glass-float rounded-[20px] border border-white/80 bg-white/65 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_38px_-12px_rgba(20,24,42,0.15)] backdrop-blur-xl"
            >
              <Waves className="mb-3 h-4 w-4 text-[#FF6B3D]" aria-hidden="true" />
              <p className="text-[14px] font-semibold leading-snug tracking-[-0.015em] text-[#0E0E0E]">
                Forward to stream.
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A4A48]">
                Send any clip to Telegram. Zero local downloads.
              </p>
            </motion.div>
          </motion.div>

          {/* Right Tilted Side Callout Card — Liquid Glass */}
          <motion.div
            style={{ x: farX, y: farY }}
            initial={{ opacity: 0, y: 24, rotate: 7 }}
            animate={{ opacity: 1, y: 0, rotate: 4 }}
            transition={{ duration: 0.75, delay: 0.67, ease: EASE_QUINT }}
            className="absolute top-14 right-2 z-20 hidden w-[216px] lg:block"
          >
            <motion.div
              animate={floatAnimate(5, 5.8, 1.1)}
              className="ed-glass-float rounded-[20px] border border-white/80 bg-white/65 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_38px_-12px_rgba(20,24,42,0.15)] backdrop-blur-xl"
            >
              <p className="font-meta mb-2.5 text-[10px] text-[#3B82F6]">
                TV · LAN · VPS
              </p>
              <p className="text-[14px] font-semibold leading-snug tracking-[-0.015em] text-[#0E0E0E]">
                Watch anywhere, locally.
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A4A48]">
                Runs on your Samsung TV remote or any browser.
              </p>
            </motion.div>
          </motion.div>

          {/* Center B&W Portrait Stage + Orbiting Liquid Glass Cards */}
          <div className="relative mx-auto flex max-w-[540px] flex-col items-center">
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 1.06,
                      clipPath: "inset(10% 10% 0% 10% round 28px)",
                    }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : {
                      opacity: 1,
                      scale: 1,
                      clipPath: "inset(0% 0% 0% 0% round 28px)",
                    }
              }
              transition={{ duration: 1.05, delay: 0.25, ease: EASE_QUINT }}
              className="relative w-full max-w-[360px] overflow-hidden rounded-[28px] sm:max-w-[430px]"
            >
              <Image
                src="/images/landing/hero-portrait.webp"
                alt="Editorial monochrome portrait representing calm, uncluttered personal streaming"
                width={864}
                height={1152}
                priority
                className="h-auto w-full object-cover mix-blend-multiply"
              />
              {/* Soft edge fade into canvas */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to bottom, rgba(246,245,242,0.85) 0%, transparent 14%, transparent 78%, #F6F5F2 100%), linear-gradient(to right, rgba(246,245,242,0.7) 0%, transparent 12%, transparent 88%, rgba(246,245,242,0.7) 100%)",
                }}
              />
            </motion.div>

            {/* Orbiting Card 1 — Upper-Left Liquid Glass */}
            <motion.div
              style={{ x: midX, y: midY }}
              initial={{ opacity: 0, y: 24, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: -3 }}
              transition={{ duration: 0.7, delay: 0.62, ease: EASE_QUINT }}
              className="absolute top-[38%] -left-10 z-20 hidden w-[200px] sm:block"
            >
              <motion.div
                animate={floatAnimate(5, 4.8, 0.4)}
                className="ed-glass-float flex items-center gap-3 rounded-[18px] border border-white/80 bg-white/65 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_36px_-12px_rgba(20,24,42,0.16)] backdrop-blur-xl"
              >
                <Send className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#0E0E0E]">
                    Telegram
                  </p>
                  <p className="truncate text-[11px] text-[#4A4A48]">
                    Forward, instant index.
                  </p>
                </div>
              </motion.div>
            </motion.div>

            {/* Orbiting Monochrome Mountain Thumbnail Framed in Liquid Glass */}
            <motion.div
              style={{ x: nearX, y: nearY }}
              initial={{ opacity: 0, y: 24, rotate: -8 }}
              animate={{ opacity: 1, y: 0, rotate: -6 }}
              transition={{ duration: 0.75, delay: 0.74, ease: EASE_QUINT }}
              className="ed-glass-float absolute bottom-[23%] -left-24 z-10 hidden w-[124px] overflow-hidden rounded-[18px] border border-white/80 bg-white/65 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_36px_-12px_rgba(20,24,42,0.18)] backdrop-blur-xl md:block"
            >
              <motion.div animate={floatAnimate(6, 5.6, 0.8)}>
                <Image
                  src="/images/landing/thumb-mountain.webp"
                  alt="Monochrome alpine cinema frame"
                  width={240}
                  height={240}
                  className="aspect-[4/3] w-full rounded-[13px] object-cover"
                />
              </motion.div>
            </motion.div>

            {/* Orbiting Card 2 — Lower-Left Foreground Liquid Glass */}
            <motion.div
              style={{ x: nearX, y: nearY }}
              initial={{ opacity: 0, y: 24, rotate: -3 }}
              animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{ duration: 0.75, delay: 0.86, ease: EASE_QUINT }}
              className="absolute bottom-[14%] -left-2 z-30 hidden w-[202px] sm:block"
            >
              <motion.div
                animate={floatAnimate(4.5, 4.4, 1.3)}
                className="ed-glass-float flex items-center gap-3 rounded-[18px] border border-white/80 bg-white/70 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_38px_-12px_rgba(20,24,42,0.18)] backdrop-blur-xl"
              >
                <Tv className="h-4 w-4 shrink-0 text-[#6D4AFF]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#0E0E0E]">
                    15 KB Tizen
                  </p>
                  <p className="truncate text-[11px] text-[#4A4A48]">
                    Native Samsung remote.
                  </p>
                </div>
              </motion.div>
            </motion.div>

            {/* Orbiting Card 3 — Mid-Right Liquid Glass */}
            <motion.div
              style={{ x: midX, y: midY }}
              initial={{ opacity: 0, y: 24, rotate: 5 }}
              animate={{ opacity: 1, y: 0, rotate: 3 }}
              transition={{ duration: 0.75, delay: 0.94, ease: EASE_QUINT }}
              className="absolute top-[48%] -right-12 z-20 hidden w-[196px] sm:block"
            >
              <motion.div
                animate={floatAnimate(5.5, 5.1, 0.6)}
                className="ed-glass-float flex items-center gap-3 rounded-[18px] border border-white/80 bg-white/65 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_36px_-12px_rgba(20,24,42,0.16)] backdrop-blur-xl"
              >
                <Radio className="h-4 w-4 shrink-0 text-[#FF6B3D]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#0E0E0E]">
                    HTTP Seek
                  </p>
                  <p className="truncate text-[11px] text-[#4A4A48]">
                    Direct byte-range play.
                  </p>
                </div>
              </motion.div>
            </motion.div>

            {/* Orbiting Monochrome Moon Thumbnail (Deep Glass Frame) */}
            <motion.div
              style={{ x: nearX, y: nearY }}
              initial={{ opacity: 0, y: 24, rotate: 8 }}
              animate={{ opacity: 1, y: 0, rotate: 6 }}
              transition={{ duration: 0.75, delay: 1.02, ease: EASE_QUINT }}
              className="absolute bottom-[10%] -right-16 z-20 hidden w-[124px] overflow-hidden rounded-[18px] border border-white/25 bg-[#121628]/90 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_18px_40px_-14px_rgba(14,18,36,0.4)] backdrop-blur-xl md:block"
            >
              <motion.div animate={floatAnimate(5, 5.4, 1.5)}>
                <Image
                  src="/images/landing/thumb-moon.webp"
                  alt="Monochrome crescent moon fine-art frame"
                  width={240}
                  height={240}
                  className="aspect-[4/3] w-full rounded-[13px] object-cover"
                />
              </motion.div>
            </motion.div>

            {/* Mobile Fallback: 2 Liquid Glass cards directly below portrait */}
            <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:hidden">
              <div className="ed-glass-float flex items-center gap-2.5 rounded-[18px] border border-white/80 bg-white/70 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_28px_-12px_rgba(20,24,42,0.12)] backdrop-blur-xl">
                <Send className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#0E0E0E]">
                    Telegram
                  </p>
                  <p className="truncate text-[11px] text-[#4A4A48]">
                    Zero downloads
                  </p>
                </div>
              </div>
              <div className="ed-glass-float flex items-center gap-2.5 rounded-[18px] border border-white/80 bg-white/70 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_28px_-12px_rgba(20,24,42,0.12)] backdrop-blur-xl">
                <Tv className="h-4 w-4 shrink-0 text-[#6D4AFF]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#0E0E0E]">
                    15 KB TV
                  </p>
                  <p className="truncate text-[11px] text-[#4A4A48]">
                    Native remote
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Corner Meta Labels */}
          <div className="mt-10 flex items-end justify-between border-t border-[rgba(14,14,14,0.08)] pt-6 lg:mt-0 lg:border-t-0 lg:pt-0">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.85, ease: EASE_IMMEDIATE }}
              className="lg:absolute lg:bottom-6 lg:left-0"
            >
              <span
                aria-hidden="true"
                className="mb-3 block h-[2px] w-7 rounded-full bg-gradient-to-r from-[#FF6B3D] to-[#7C5CFF]"
              />
              <p className="text-[12px] leading-snug text-[#4A4A48]">
                Built for Samsung Tizen OS
                <br />
                <span className="text-[#8A8A86]">FastAPI · SQLite · Telegram</span>
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.92, ease: EASE_IMMEDIATE }}
              className="text-right lg:absolute lg:right-0 lg:bottom-6"
            >
              <span aria-hidden="true" className="mb-2 block text-sm text-[#FF6B3D]">
                ✦
              </span>
              <p className="text-[12px] leading-snug text-[#4A4A48]">
                Less clutter.
                <br />
                <span className="text-[#8A8A86]">More cinema.</span>
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
