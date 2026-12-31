"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Gamepad2,
  History,
  Play,
  Radio,
  Send,
  Server,
  Sparkles,
  Tv,
  Wifi,
} from "lucide-react";
import {
  CountUpMetric,
  EASE_IMMEDIATE,
  EASE_QUINT,
  EditorialReveal,
  MorphCopyButton,
  OdometerNumber,
  PillCta,
} from "./MotionPrimitives";

export const REPO_URL = "https://github.com/pius-code/juvies";
export const PROFILE_URL = "https://github.com/pius-code";

const AI_AGENT_PROMPT = `Help me set up and run Juvies (https://github.com/pius-code/juvies) — a self-hosted streaming backend + standalone Samsung Smart TV (Tizen) app — from start to finish.

STRICT RULES FOR YOU (THE AI AGENT):
- NEVER assume, invent, or guess any personal credentials, API keys, Telegram IDs, IP addresses, or passwords.
- Whenever a step requires human input or action (creating a Telegram bot, getting API keys, finding a TV IP, pressing remote buttons, signing into a Samsung account), STOP and ask me clearly with step-by-step instructions before continuing.
- Verify each step works before moving to the next one.

WALK ME THROUGH THESE STEPS IN ORDER:
1. Check prerequisites on my machine (git, python3 >= 3.11, uv, and optionally node/npm). Help me install any missing tool.
2. Clone https://github.com/pius-code/juvies and cd into it.
3. Backend setup (backend/):
   - Copy backend/.env.example to backend/.env.
   - Ask ME to provide:
     a) TELEGRAM_BOT_TOKEN (walk me through messaging @BotFather -> /newbot -> choosing a name & username ending in "bot").
     b) TELEGRAM_API_ID and TELEGRAM_API_HASH (from https://my.telegram.org -> API development tools).
     c) My numeric Telegram User ID for ALLOWED_UPLOADER_IDS (walk me through messaging @userinfobot).
     d) Optional TMDB_API_KEY (from https://www.themoviedb.org/settings/api for HD posters & descriptions).
   - Write those values into backend/.env and start the FastAPI server with:
     uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
   - Verify http://localhost:8000/health returns {"status":"ok"}.
   - Ask me to forward a personal video to my new Telegram bot to confirm the bot replies and adds it to the library.
4. Samsung Smart TV app setup (tizen/):
   - Find my computer's local LAN IP address and ask me to confirm my Samsung TV is on the same Wi-Fi (mention the WPA2-Personal hotspot tip if needed).
   - Ask me for my Samsung TV's IP address (Settings -> General -> Network -> Network Status -> IP Settings).
   - Walk me through enabling Developer Mode on my Samsung TV:
     Apps -> type 12345 on remote -> Developer Mode ON -> enter my computer's IP -> OK -> FULL cold reboot (hold Power button 5+ seconds until Samsung logo appears, or unplug for 10 seconds).
   - Update API_BASE in tizen/app.js to my computer's LAN IP (or my VPS IP if I want 24/7 hosting).
   - Walk me through installing the TizenTV extension in VS Code, connecting to my TV on port 26101 in Device Manager, creating a free Samsung TV certificate in Certificate Manager (signing in myself), and clicking Build Project -> Run Project on the tizen/ folder.
5. Optional: Ask if I also want to deploy backend/ to a 24/7 Ubuntu VPS with systemd, or run the optional Next.js web app (frontend/).

At the end, remind me to:
- Star the repo (https://github.com/pius-code/juvies) and follow @pius-code on GitHub (https://github.com/pius-code) to support the project!
- Open an Issue or Pull Request on GitHub if I hit any bugs or want to contribute improvements (like LG webOS or Android TV support).`;

const STACK_ITEMS = [
  "Samsung Tizen OS",
  "FastAPI",
  "Telegram Bot API",
  "SQLite",
  "HTTP Byte-Range",
  "TMDB Metadata",
  "ES5 10-Foot UI",
  "Next.js 16",
];

const SETUP_STEPS = [
  {
    num: "01",
    eyebrow: "BACKEND · 2 MIN",
    accent: "#FF6B3D",
    soft: "rgba(255, 176, 128, 0.36)",
    title: "Clone and configure your private bot",
    desc: "Grab a Telegram Bot Token from @BotFather, your API ID and Hash from my.telegram.org, and your numeric User ID from @userinfobot. Paste them into backend/.env and start FastAPI.",
    code: "git clone https://github.com/pius-code/juvies.git\ncd juvies/backend && cp .env.example .env\nuv run uvicorn app.main:app --host 0.0.0.0 --port 8000",
    copyable: true,
  },
  {
    num: "02",
    eyebrow: "INGEST · INSTANT",
    accent: "#2563EB",
    soft: "rgba(138, 186, 255, 0.36)",
    title: "Forward a video — zero downloading",
    desc: "Forward any personal video or home recording to your bot in Telegram. Nothing touches your local disk: FastAPI indexes the file and streams bytes on demand with full HTTP range seeking.",
    code: "Telegram Bot  →  Forward clip  →  206 Partial Content stream ready",
    copyable: false,
  },
  {
    num: "03",
    eyebrow: "SAMSUNG TV · 1 MIN",
    accent: "#7C5CFF",
    soft: "rgba(186, 174, 255, 0.36)",
    title: "Turn on Developer Mode and cold reboot",
    desc: "Put your computer and TV on the same Wi-Fi. Open Apps on your TV, type 12345 on the remote, toggle Developer Mode ON, enter your laptop IP, and hold the Power button for 5 seconds for a full cold reboot.",
    code: "TV Apps  →  12345  →  Developer Mode ON  →  Enter LAN IP  →  Hold Power 5s",
    copyable: false,
  },
  {
    num: "04",
    eyebrow: "SIDELOAD · PERMANENT",
    accent: "#16A34A",
    soft: "rgba(148, 224, 178, 0.36)",
    title: "Build and install via VS Code TizenTV",
    desc: "Update API_BASE in tizen/app.js, connect your TV on port 26101 in the TizenTV extension, sign a free Samsung TV certificate, and run Build → Run. Juvies stays permanently in your TV Apps menu.",
    code: 'var API_BASE = "http://192.168.1.42:8000";\n// VS Code TizenTV → Build Project → Run Project',
    copyable: true,
  },
];

const FIELD_NOTES = [
  {
    quote:
      "At roughly 15 KB of plain HTML, CSS, and ES5 JavaScript, the TV app opens instantaneously even on five-year-old Samsung Tizen sets.",
    author: "Tizen Client Architecture",
    meta: "tizen/app.js · Zero framework overhead",
    accent: "#7C5CFF",
    soft: "rgba(186, 174, 255, 0.36)",
  },
  {
    quote:
      "Forwarding a video to Telegram skips gigabytes of local storage. Your server fetches only the exact byte range your TV is playing right now.",
    author: "Direct Byte-Range Proxy",
    meta: "backend/app · FastAPI + Telethon",
    accent: "#2563EB",
    soft: "rgba(138, 186, 255, 0.36)",
  },
  {
    quote:
      "A single normal power press only puts a Samsung TV into standby. Holding Power for five seconds performs the cold reboot needed to open port 26101.",
    author: "Living-Room Setup Note",
    meta: "Developer Mode · Hardware verified",
    accent: "#FF6B3D",
    soft: "rgba(255, 176, 128, 0.36)",
  },
  {
    quote:
      "Drop backend/ onto any small 1 GB Ubuntu VPS with systemd and your Samsung TV stays standalone even when your laptop lid is shut.",
    author: "Always-On Deployment",
    meta: "~125 MB RAM · systemd service",
    accent: "#16A34A",
    soft: "rgba(148, 224, 178, 0.36)",
  },
];

const TV_TILES = [
  {
    title: "Kyoto Tape",
    meta: "2025 · 42m",
    accent: "#FF6B3D",
    bg: "linear-gradient(145deg, #2D1816 0%, #7C301E 60%, #D96B43 100%)",
    idleBg: "linear-gradient(145deg, rgba(255,228,214,0.55) 0%, rgba(255,255,255,0.78) 100%)",
  },
  {
    title: "Alpine 16mm",
    meta: "2024 · 18m",
    accent: "#3B82F6",
    bg: "linear-gradient(145deg, #101D33 0%, #1F4578 58%, #548CE0 100%)",
    idleBg: "linear-gradient(145deg, rgba(220,235,255,0.55) 0%, rgba(255,255,255,0.78) 100%)",
  },
  {
    title: "Studio Session",
    meta: "2026 · 54m",
    accent: "#7C5CFF",
    bg: "linear-gradient(145deg, #1C1533 0%, #422F7D 58%, #856DF0 100%)",
    idleBg: "linear-gradient(145deg, rgba(234,228,255,0.55) 0%, rgba(255,255,255,0.78) 100%)",
  },
];

export function StackMarquee() {
  return (
    <section
      aria-label="Core stack"
      className="border-y border-[rgba(14,14,14,0.08)] bg-white/40 py-6 backdrop-blur-md sm:py-7"
    >
      <div
        className="ed-marquee-wrap overflow-hidden"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
        }}
      >
        <div className="ed-marquee-track items-center gap-10 sm:gap-12">
          {[...STACK_ITEMS, ...STACK_ITEMS].map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex items-center gap-10 text-[#0E0E0E]/55 sm:gap-12"
            >
              <span className="font-meta whitespace-nowrap text-[12px] font-medium tracking-[0.12em]">
                {item}
              </span>
              <span aria-hidden="true" className="text-[10px] opacity-35">
                ✦
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ArchitectureBento() {
  const [focusedTile, setFocusedTile] = useState(0);

  const cycleTile = (dir: -1 | 1) => {
    setFocusedTile((prev) => (prev + dir + TV_TILES.length) % TV_TILES.length);
  };

  return (
    <section
      id="architecture"
      className="relative overflow-hidden py-[clamp(64px,10vw,144px)]"
    >
      {/* Sunlit ambient color field behind Liquid Glass bento cards */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0">
        <div
          className="absolute top-[22%] left-[8%] h-[420px] w-[420px] rounded-full opacity-45 blur-[100px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,170,125,0.52) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute right-[6%] bottom-[16%] h-[440px] w-[440px] rounded-full opacity-45 blur-[100px]"
          style={{
            background:
              "radial-gradient(circle, rgba(132,182,255,0.5) 0%, rgba(190,175,255,0.28) 50%, transparent 74%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-[clamp(16px,4vw,48px)]">
        <EditorialReveal className="max-w-[680px]">
          <p className="font-meta text-[#FF6B3D]">01 — Architecture</p>
          <h2 className="ed-h2 mt-3 text-[#0E0E0E]">
            Two quiet pieces. Zero bloat.
          </h2>
          <p className="ed-body-lg mt-5 max-w-[54ch] text-[#4A4A48]">
            You don&apos;t even need the web app running to watch on your television.
            The repository ships a lean FastAPI streaming proxy and a native Tizen app.
          </p>
        </EditorialReveal>

        {/* Asymmetric 12-Col Liquid Glass Bento */}
        <div className="mt-12 grid grid-cols-1 gap-5 sm:mt-14 sm:gap-6 lg:grid-cols-12">
          {/* Large 7-Col Interactive TV Client Card */}
          <EditorialReveal className="lg:col-span-7">
            <div className="ed-card flex h-full flex-col justify-between p-5 sm:p-8">
              <div>
                <p className="font-meta text-[#7C5CFF]">01 — Native TV App</p>
                <h3 className="ed-h3 mt-3 text-[#0E0E0E]">
                  A 15 KB Samsung Tizen interface built for your remote.
                </h3>
                <p className="ed-body mt-3 max-w-[52ch] text-[#4A4A48]">
                  Plain HTML, CSS, and ES5 JavaScript. Try the mini D-pad below —
                  every focus transition uses instant hardware-friendly motion.
                </p>
              </div>

              {/* Interactive Editorial 10-Foot TV Mock (Mobile-Friendly Stack -> 3-Col) */}
              <div className="ed-card-visual mt-7 rounded-[18px] border border-white/80 bg-white/55 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_24px_-12px_rgba(18,22,40,0.1)] backdrop-blur-md sm:mt-8 sm:rounded-[20px] sm:p-5">
                <div className="flex items-center justify-between border-b border-[rgba(14,14,14,0.08)] pb-3">
                  <span className="font-meta text-[11px] text-[#0E0E0E]">
                    Tizen 10-Foot Preview
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cycleTile(-1)}
                      aria-label="Previous TV tile"
                      className="ed-glass-pill flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-white/80 text-[#0E0E0E] shadow-[0_0_0_1px_rgba(14,14,14,0.08)] transition-transform duration-200 ease-[cubic-bezier(0,0,0.5,1)] hover:scale-105 active:scale-95"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleTile(1)}
                      aria-label="Next TV tile"
                      className="ed-glass-pill flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-white/80 text-[#0E0E0E] shadow-[0_0_0_1px_rgba(14,14,14,0.08)] transition-transform duration-200 ease-[cubic-bezier(0,0,0.5,1)] hover:scale-105 active:scale-95"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {TV_TILES.map((tile, idx) => {
                    const active = idx === focusedTile;
                    return (
                      <button
                        key={tile.title}
                        type="button"
                        onClick={() => setFocusedTile(idx)}
                        style={{ background: active ? tile.bg : tile.idleBg }}
                        className={`group relative flex flex-col justify-between overflow-hidden rounded-[14px] border p-4 text-left transition-all duration-300 ease-[cubic-bezier(0,0,0.5,1)] ${
                          active
                            ? "scale-[1.01] border-white/30 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_14px_30px_-10px_rgba(18,24,48,0.42)]"
                            : "border-white/80 text-[#0E0E0E] hover:scale-[1.01]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] opacity-65">
                            0{idx + 1}
                          </span>
                          {active && (
                            <Play
                              className="h-3.5 w-3.5 fill-current text-white"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="mt-6 sm:mt-8">
                          <p className="truncate text-[14px] font-medium">
                            {tile.title}
                          </p>
                          <p
                            className={`mt-0.5 font-mono text-[10px] ${
                              active ? "text-white/75" : "text-[#4A4A48]"
                            }`}
                          >
                            {tile.meta}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[11px] text-[#4A4A48]">
                  <span>D-PAD: BROWSE · OK: PLAY · ±15S</span>
                  <span
                    className="font-medium"
                    style={{ color: TV_TILES[focusedTile].accent }}
                  >
                    FOCUS 0{focusedTile + 1} / 03
                  </span>
                </div>
              </div>
            </div>
          </EditorialReveal>

          {/* Right 5-Col Stacked Liquid Glass Cards */}
          <div className="flex flex-col gap-5 sm:gap-6 lg:col-span-5">
            <EditorialReveal delay={0.08}>
              <div className="ed-card p-5 sm:p-8">
                <p className="font-meta text-[#2563EB]">02 — Ingest</p>
                <h3 className="ed-h3 mt-3 text-[#0E0E0E]">
                  Telegram as your zero-storage inbox.
                </h3>
                <p className="ed-body mt-2.5 text-[#4A4A48]">
                  Forward a recording to your private bot. FastAPI records its
                  metadata in SQLite and proxies exact byte ranges directly.
                </p>

                {/* Crisp Liquid Glass Pipeline with Live Traveling Signal Line */}
                <div className="ed-card-visual mt-6 flex items-center justify-between gap-2 rounded-[14px] border border-white/80 bg-white/55 px-3.5 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    <span className="font-mono text-[11px] font-medium text-[#0E0E0E]">
                      Bot
                    </span>
                  </div>

                  <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-[rgba(14,14,14,0.1)]">
                    <span
                      aria-hidden="true"
                      className="ed-signal-dot absolute top-0 left-0 h-full w-8 rounded-full bg-gradient-to-r from-transparent via-[#3B82F6] to-[#FF6B3D]"
                    />
                  </div>

                  <span className="font-mono text-[10px] font-medium text-[#D94E22]">
                    HTTP 206
                  </span>

                  <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-[rgba(14,14,14,0.1)]">
                    <span
                      aria-hidden="true"
                      className="ed-signal-dot absolute top-0 left-0 h-full w-8 rounded-full bg-gradient-to-r from-transparent via-[#FF6B3D] to-[#7C5CFF]"
                      style={{ animationDelay: "0.7s" }}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Tv className="h-4 w-4 text-[#6D4AFF]" aria-hidden="true" />
                    <span className="font-mono text-[11px] font-medium text-[#0E0E0E]">
                      TV
                    </span>
                  </div>
                </div>
              </div>
            </EditorialReveal>

            <EditorialReveal delay={0.14}>
              <div className="ed-card flex flex-1 flex-col justify-between p-5 sm:p-8">
                <div>
                  <p className="font-meta text-[#16A34A]">03 — Browser Client</p>
                  <h3 className="ed-h3 mt-3 text-[#0E0E0E]">
                    Optional web player for laptops and phones.
                  </h3>
                  <p className="ed-body mt-2.5 text-[#4A4A48]">
                    Watch in any browser or test keyboard D-pad navigation with{" "}
                    <code className="font-mono text-[13px] font-medium text-[#0E0E0E]">
                      /?tv=1
                    </code>
                    .
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[rgba(14,14,14,0.08)] pt-4">
                  <span className="font-meta text-[#8A8A86]">
                    Included in frontend/
                  </span>
                  <Link
                    href="/app"
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#FF6B3D] transition-colors hover:text-[#0E0E0E]"
                  >
                    <span>Open /app</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </EditorialReveal>
          </div>

          {/* Full-width 12-Col Liquid Glass Metrics Strip */}
          <EditorialReveal delay={0.18} className="lg:col-span-12">
            <div className="ed-card grid grid-cols-2 divide-y divide-[rgba(14,14,14,0.08)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              {[
                { label: "TIZEN APP SIZE", target: 15, suffix: " KB" },
                { label: "LOCAL VIDEO DISK", target: 0, suffix: " GB" },
                { label: "VPS MEMORY", target: 125, prefix: "~", suffix: " MB" },
                { label: "INSTALL STEPS", target: 4, suffix: "" },
              ].map((stat) => (
                <div key={stat.label} className="p-5 sm:p-8">
                  <p className="font-meta text-[#6A6A66]">{stat.label}</p>
                  <p className="font-editorial mt-2.5 text-3xl tracking-[-0.03em] text-[#0E0E0E] sm:mt-3 sm:text-5xl">
                    <CountUpMetric
                      target={stat.target}
                      prefix={stat.prefix}
                      suffix={stat.suffix}
                    />
                  </p>
                </div>
              ))}
            </div>
          </EditorialReveal>
        </div>
      </div>
    </section>
  );
}

export function StickyHowItWorks() {
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) setActiveStep(idx);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const currentStep = SETUP_STEPS[activeStep];

  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden border-t border-[rgba(14,14,14,0.08)] py-[clamp(64px,10vw,144px)]"
    >
      {/* Subtle sunlit refraction glow behind sticky setup cards */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0">
        <div
          className="absolute top-[25%] right-[12%] h-[420px] w-[420px] rounded-full opacity-55 blur-[110px] transition-colors duration-700"
          style={{
            background: `radial-gradient(circle, ${currentStep.soft} 0%, transparent 72%)`,
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-[clamp(16px,4vw,48px)]">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Sticky Left Column with Upright Color-Synced Odometer Counter */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <p
                className="font-meta transition-colors duration-300"
                style={{ color: currentStep.accent }}
              >
                02 — How It Works
              </p>
              <h2 className="ed-h2 mt-3 text-[#0E0E0E]">
                From GitHub to your living room.
              </h2>
              <p className="ed-body-lg mt-5 max-w-[44ch] text-[#4A4A48]">
                Four deliberate steps. Keep full ownership of your credentials,
                your hardware, and your personal library.
              </p>

              {/* Giant Upright Color-Synced Odometer Step Indicator */}
              <div className="mt-10 hidden items-baseline gap-4 border-t border-[rgba(14,14,14,0.08)] pt-8 lg:flex">
                <span
                  className="transition-colors duration-300"
                  style={{ color: currentStep.accent }}
                >
                  <OdometerNumber
                    value={currentStep.num}
                    className="font-editorial text-[84px] leading-none tracking-[-0.04em]"
                  />
                </span>
                <span className="font-meta text-[#4A4A48]">
                  / 0{SETUP_STEPS.length} — {currentStep.eyebrow}
                </span>
              </div>
            </div>
          </div>

          {/* Scrolling Right Liquid Glass Steps Column */}
          <div className="space-y-5 sm:space-y-6 lg:col-span-7">
            {SETUP_STEPS.map((step, idx) => {
              const isCurrent = idx === activeStep;
              return (
                <div
                  key={step.num}
                  data-step-index={idx}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                >
                  <EditorialReveal delay={idx * 0.04}>
                    <article
                      className="ed-card p-5 sm:p-8"
                      style={
                        isCurrent
                          ? {
                              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.96), 0 0 0 1px ${step.accent}33, 0 18px 42px -16px rgba(24,28,48,0.16)`,
                            }
                          : undefined
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="font-meta text-[#6A6A66]">
                          <span style={{ color: step.accent }}>{step.num}</span> —{" "}
                          {step.eyebrow}
                        </span>
                        {step.copyable && (
                          <MorphCopyButton
                            text={step.code}
                            label="Copy snippet"
                            copiedLabel="Copied"
                            variant="subtle"
                          />
                        )}
                      </div>

                      <h3 className="ed-h3 mt-4 text-[#0E0E0E]">
                        {step.title}
                      </h3>
                      <p className="ed-body mt-3 max-w-[58ch] text-[#4A4A48]">
                        {step.desc}
                      </p>

                      <pre className="mt-5 max-w-full overflow-x-auto rounded-[14px] border border-white/75 bg-[#F6F5F2]/85 px-4 py-3.5 font-mono text-[11px] leading-relaxed text-[#0E0E0E] shadow-[inset_0_1px_2px_rgba(14,14,14,0.04)] sm:mt-6 sm:text-[12px]">
                        <code>{step.code}</code>
                      </pre>
                    </article>
                  </EditorialReveal>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Secondary Cinematic Atmospheric Section — Liquid Glass over Golden-Hour Photography.
 */
export function CinematicSection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const imageY = useTransform(scrollYProgress, [0, 1], ["-7%", "7%"]);

  const chips = [
    {
      icon: Gamepad2,
      title: "Remote Native",
      sub: "D-pad, Play, Pause, ±15s",
    },
    {
      icon: Radio,
      title: "Direct Stream",
      sub: "Zero disk downloads",
    },
    {
      icon: Film,
      title: "Auto Artwork",
      sub: "Optional TMDB posters",
    },
    {
      icon: History,
      title: "Instant Resume",
      sub: "Pick up where you paused",
    },
  ];

  return (
    <section className="px-[clamp(12px,2.5vw,32px)] py-4 sm:py-6">
      <div
        ref={containerRef}
        className="relative mx-auto min-h-[540px] max-w-[1360px] overflow-hidden rounded-[24px] bg-[#142030] shadow-[0_24px_64px_-20px_rgba(14,20,38,0.32)] sm:min-h-[680px] sm:rounded-[28px]"
      >
        {/* Parallax Landscape Image */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: imageY }}
          className="absolute -inset-y-12 inset-x-0"
        >
          <Image
            src="/images/landing/cinematic-landscape.webp"
            alt="Golden hour hillside meadow with an iridescent ribbon of light sweeping across a calm twilight sky"
            fill
            sizes="(max-width: 1360px) 100vw, 1360px"
            className="object-cover object-center"
          />
        </motion.div>

        {/* Subtle Iridescent Overlay Drift */}
        <div
          aria-hidden="true"
          className="ed-ribbon-shimmer pointer-events-none absolute inset-0 opacity-28 mix-blend-screen"
          style={{
            backgroundImage:
              "linear-gradient(115deg, transparent 20%, rgba(255,198,217,0.38) 45%, rgba(214,200,255,0.38) 60%, rgba(255,227,181,0.34) 75%, transparent 90%)",
          }}
        />

        {/* Editorial Contrast Scrim (Left & Bottom only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, rgba(10,16,26,0.72) 0%, rgba(10,16,26,0.4) 52%, rgba(10,16,26,0.14) 100%), linear-gradient(to top, rgba(10,14,22,0.82) 0%, rgba(10,14,22,0.22) 40%, transparent 65%)",
          }}
        />

        {/* Content Overlay */}
        <div className="relative z-10 flex min-h-[540px] flex-col justify-between p-6 sm:min-h-[680px] sm:p-14 lg:p-16">
          {/* Top-left atmospheric headline block */}
          <EditorialReveal className="max-w-[580px] pt-2 sm:pt-4">
            <p className="font-meta inline-flex items-center gap-2 text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-[#FFD79A]" aria-hidden="true" />
              <span>A calmer way to own your media</span>
            </p>

            <h2 className="ed-h2 mt-4 text-white sm:mt-5">
              Cinema Without
              <span className="block text-[#E9DEFF]">The Noise.</span>
            </h2>

            <p className="ed-body-lg mt-4 max-w-[44ch] text-white/85 sm:mt-5">
              No algorithmic feeds, no autoplay trailers, no subscriptions.
              Just the personal films and recordings you sent yourself, ready on
              your living-room screen.
            </p>

            <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <PillCta href="/app" variant="light" icon="arrow">
                Launch Web Preview
              </PillCta>
              <PillCta href={REPO_URL} external variant="ghostLight" icon="external">
                Read the Source
              </PillCta>
            </div>
          </EditorialReveal>

          {/* Bottom Edge: 4 Liquid Glass Feature Cards Over Photography */}
          <div className="mt-12 grid grid-cols-1 gap-3 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4">
            {chips.map((chip) => {
              const Icon = chip.icon;
              return (
                <div
                  key={chip.title}
                  className="ed-glass-photo flex items-center gap-3.5 rounded-[18px] border border-white/25 bg-white/12 px-4 py-3.5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
                >
                  <Icon className="h-4 w-4 shrink-0 text-white/90" aria-hidden="true" />
                  <div>
                    <p className="text-[14px] font-medium text-white">
                      {chip.title}
                    </p>
                    <p className="text-[12px] text-white/75">{chip.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function FieldNotesQuotes() {
  const [index, setIndex] = useState(0);
  const current = FIELD_NOTES[index];

  const prev = () =>
    setIndex((i) => (i - 1 + FIELD_NOTES.length) % FIELD_NOTES.length);
  const next = () => setIndex((i) => (i + 1) % FIELD_NOTES.length);

  return (
    <section className="relative overflow-hidden py-[clamp(64px,10vw,144px)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0">
        <div
          className="absolute top-1/2 left-1/2 h-[360px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-[105px] transition-colors duration-700"
          style={{
            background: `radial-gradient(ellipse, ${current.soft} 0%, transparent 72%)`,
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1040px] px-[clamp(16px,4vw,48px)]">
        <div className="ed-card p-6 sm:p-12">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(14,14,14,0.08)] pb-5">
            <p
              className="font-meta transition-colors duration-300"
              style={{ color: current.accent }}
            >
              03 — Engineering Notes
            </p>
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="font-meta text-[#0E0E0E]">
                <OdometerNumber value={`0${index + 1}`} /> / 0{FIELD_NOTES.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous note"
                  className="ed-glass-pill flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/80 text-[#0E0E0E] shadow-[0_0_0_1px_rgba(14,14,14,0.08)] transition-colors hover:bg-white"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next note"
                  className="ed-glass-pill flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/80 text-[#0E0E0E] shadow-[0_0_0_1px_rgba(14,14,14,0.08)] transition-colors hover:bg-white"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Chromatic Hairline Progress Bar */}
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[rgba(14,14,14,0.06)]">
            <motion.div
              className="h-full rounded-full"
              style={{
                background: "linear-gradient(90deg, #FF6B3D, #7C5CFF, #3B82F6)",
              }}
              initial={false}
              animate={{ width: `${((index + 1) / FIELD_NOTES.length) * 100}%` }}
              transition={{ duration: 0.35, ease: EASE_IMMEDIATE }}
            />
          </div>

          <div className="mt-8 min-h-[210px] sm:mt-10 sm:min-h-[185px]">
            <AnimatePresence mode="wait">
              <motion.blockquote
                key={index}
                initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -14, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: EASE_QUINT }}
              >
                <p className="font-editorial text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.14] tracking-[-0.025em] text-[#0E0E0E]">
                  &ldquo;{current.quote}&rdquo;
                </p>
                <footer className="mt-7 flex items-baseline gap-3 sm:mt-8">
                  <span
                    className="font-mono text-[12px] font-medium"
                    style={{ color: current.accent }}
                  >
                    0{index + 1}
                  </span>
                  <div>
                    <p className="text-[14px] font-medium text-[#0E0E0E]">
                      {current.author}
                    </p>
                    <p className="font-meta text-[11px] text-[#8A8A86]">
                      {current.meta}
                    </p>
                  </div>
                </footer>
              </motion.blockquote>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AiAgentPromptSection() {
  return (
    <section
      id="ai-prompt"
      className="relative overflow-hidden border-t border-[rgba(14,14,14,0.08)] py-[clamp(64px,10vw,144px)]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0">
        <div
          className="absolute top-[18%] left-[12%] h-[360px] w-[360px] rounded-full opacity-45 blur-[100px]"
          style={{
            background:
              "radial-gradient(circle, rgba(164,148,255,0.45) 0%, transparent 72%)",
          }}
        />
        <div
          className="absolute right-[12%] bottom-[12%] h-[360px] w-[360px] rounded-full opacity-45 blur-[100px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,176,130,0.48) 0%, transparent 72%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1040px] px-[clamp(16px,4vw,48px)]">
        <EditorialReveal>
          <div className="ed-card overflow-hidden p-5 sm:p-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-[580px]">
                <p className="font-meta text-[#7C5CFF]">
                  04 — Guided Automation
                </p>
                <h2 className="ed-h2 mt-3 text-[#0E0E0E]">
                  Let your coding agent wire it up.
                </h2>
                <p className="ed-body mt-4 text-[#4A4A48]">
                  Paste this prompt into Antigravity, Claude Code, Cursor, Codex,
                  or Windsurf. It verifies prerequisites, configures FastAPI, and
                  pauses whenever your personal keys or TV remote are needed.
                </p>
              </div>

              <MorphCopyButton
                text={AI_AGENT_PROMPT}
                label="Copy setup prompt"
                copiedLabel="Prompt copied"
                variant="ink"
                className="shrink-0 self-start sm:self-end"
              />
            </div>

            <div className="mt-7 max-h-[300px] overflow-y-auto rounded-[16px] border border-white/75 bg-[#F6F5F2]/80 p-4 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-[#3A3A38] shadow-[inset_0_1px_2px_rgba(14,14,14,0.04)] backdrop-blur-sm sm:mt-8 sm:max-h-[320px] sm:p-5 sm:text-[12px]">
              {AI_AGENT_PROMPT}
            </div>
          </div>
        </EditorialReveal>
      </div>
    </section>
  );
}

export function HostingOptionsSection() {
  return (
    <section
      id="hosting"
      className="relative overflow-hidden border-t border-[rgba(14,14,14,0.08)] py-[clamp(64px,10vw,144px)]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0">
        <div
          className="absolute top-[30%] left-[6%] h-[380px] w-[380px] rounded-full opacity-45 blur-[100px]"
          style={{
            background:
              "radial-gradient(circle, rgba(138,192,255,0.48) 0%, transparent 72%)",
          }}
        />
        <div
          className="absolute right-[8%] bottom-[12%] h-[380px] w-[380px] rounded-full opacity-40 blur-[100px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,168,124,0.45) 0%, transparent 72%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-[clamp(16px,4vw,48px)]">
        <EditorialReveal className="max-w-[640px]">
          <p className="font-meta text-[#16A34A]">05 — Self-Hosting</p>
          <h2 className="ed-h2 mt-3 text-[#0E0E0E]">
            Free and open source. Two ways to run.
          </h2>
          <p className="ed-body-lg mt-5 text-[#4A4A48]">
            Start over your home Wi-Fi in five minutes, or move the backend to a
            small Ubuntu server for standalone 24/7 playback.
          </p>
        </EditorialReveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:mt-14 lg:grid-cols-2">
          {/* Option 1: Daylight Liquid Glass */}
          <EditorialReveal>
            <div className="ed-card flex h-full flex-col justify-between p-6 sm:p-10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-meta text-[#2563EB]">
                    01 — LOCAL LAN
                  </span>
                  <Wifi className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                </div>

                <h3 className="font-editorial mt-5 text-4xl tracking-[-0.03em] text-[#0E0E0E] sm:mt-6 sm:text-5xl">
                  Laptop &amp; Wi-Fi
                </h3>
                <p className="ed-body mt-3 text-[#4A4A48]">
                  Ideal for trying Juvies right now. Your laptop runs FastAPI
                  over your local network while your TV connects directly.
                </p>

                <ul className="mt-7 space-y-3 border-t border-[rgba(14,14,14,0.08)] pt-6 text-[14px] text-[#4A4A48] sm:mt-8">
                  <li>• Zero hosting cost — runs on Python 3.11 + uv</li>
                  <li>• Full Samsung TV sideload via VS Code TizenTV</li>
                  <li>• Optional Next.js web app at localhost:3000</li>
                  <li>• Works over phone hotspot (WPA2-Personal)</li>
                </ul>
              </div>

              <div className="mt-9 sm:mt-10">
                <PillCta href="#how-it-works" variant="secondary" icon="arrow" className="w-full sm:w-auto">
                  Follow 4-step guide
                </PillCta>
              </div>
            </div>
          </EditorialReveal>

          {/* Option 2: Featured Deep Twilight Liquid Glass Card (explicit dark bg + glass sheen so always crisp) */}
          <EditorialReveal delay={0.08}>
            <div
              className="ed-glass-dark flex h-full flex-col justify-between rounded-[20px] border border-white/15 bg-[#111524] p-6 text-[#F6F5F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_20px_50px_-16px_rgba(10,14,28,0.45)] backdrop-blur-xl sm:p-10"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 88% 12%, rgba(255, 107, 61, 0.24) 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(99, 134, 255, 0.22) 0%, transparent 52%), linear-gradient(145deg, rgba(19, 22, 36, 0.95) 0%, rgba(12, 14, 24, 0.99) 100%)",
              }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-meta text-[#FF9B7A]">
                    02 — RECOMMENDED · ALWAYS ON
                  </span>
                  <Server className="h-4 w-4 text-white/70" aria-hidden="true" />
                </div>

                <h3 className="font-editorial mt-5 text-4xl tracking-[-0.03em] text-[#F6F5F2] sm:mt-6 sm:text-5xl">
                  24/7 Ubuntu VPS
                </h3>
                <p className="ed-body mt-3 text-white/80">
                  Copy{" "}
                  <code className="font-mono text-[13px] font-medium text-white">
                    backend/
                  </code>{" "}
                  to any 1 GB Ubuntu VPS with the included systemd unit. Your
                  Samsung TV streams even when your laptop is off.
                </p>

                <ul className="mt-7 space-y-3 border-t border-white/15 pt-6 text-[14px] text-white/85 sm:mt-8">
                  <li>• ~125 MB RAM footprint under systemd</li>
                  <li>• Permanent API_BASE inside tizen/app.js</li>
                  <li>• Instant Telegram bot forwarding from anywhere</li>
                  <li>• 100% standalone Samsung Smart TV experience</li>
                </ul>
              </div>

              <div className="mt-9 sm:mt-10">
                <PillCta href={REPO_URL} external variant="light" icon="external" className="w-full sm:w-auto">
                  View systemd guide on GitHub
                </PillCta>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </div>
    </section>
  );
}

export function FinalCtaAndFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-[rgba(14,14,14,0.08)] pt-[clamp(64px,10vw,144px)]">
      {/* Subtle sunlit horizon glow rising from the bottom */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-0 h-[420px]">
        <div
          className="absolute bottom-[-80px] left-1/2 h-[380px] w-[860px] -translate-x-1/2 rounded-full opacity-55 blur-[110px]"
          style={{
            background:
              "radial-gradient(ellipse, rgba(255,176,128,0.5) 0%, rgba(196,178,255,0.36) 45%, rgba(138,194,255,0.28) 72%, transparent 90%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-[clamp(16px,4vw,48px)]">
        {/* Final Editorial CTA */}
        <EditorialReveal className="mx-auto max-w-[780px] text-center">
          <p className="font-meta text-[#FF6B3D]">Built in the open</p>
          <h2 className="ed-display mt-3 text-[#0E0E0E]">
            Ready to own your screen<span className="text-[#FF6B3D]">?</span>
          </h2>
          <p className="ed-body-lg mx-auto mt-5 max-w-[48ch] text-[#4A4A48]">
            Star the repository, inspect every line of code, or open a Pull
            Request for LG webOS and Android TV support.
          </p>
          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center">
            <PillCta href={REPO_URL} external variant="primary" icon="external">
              Star on GitHub
            </PillCta>
            <PillCta href="/app" variant="secondary" icon="arrow">
              Open Web App
            </PillCta>
          </div>
        </EditorialReveal>

        {/* 4-Column Editorial Footer Links */}
        <div className="mt-20 grid grid-cols-2 gap-8 border-t border-[rgba(14,14,14,0.08)] pt-12 sm:mt-24 sm:grid-cols-4">
          <div>
            <p className="font-meta text-[#8A8A86]">Product</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#4A4A48]">
              <li>
                <a href="#architecture" className="hover:text-[#0E0E0E]">
                  Architecture
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#0E0E0E]">
                  4-Step Setup
                </a>
              </li>
              <li>
                <a href="#hosting" className="hover:text-[#0E0E0E]">
                  Self-Hosting
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-meta text-[#8A8A86]">Clients</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#4A4A48]">
              <li>
                <Link href="/app" className="hover:text-[#0E0E0E]">
                  Web Preview
                </Link>
              </li>
              <li>
                <Link href="/browse" className="hover:text-[#0E0E0E]">
                  Browse Library
                </Link>
              </li>
              <li>
                <a href="#ai-prompt" className="hover:text-[#0E0E0E]">
                  AI Setup Prompt
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-meta text-[#8A8A86]">Open Source</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#4A4A48]">
              <li>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#0E0E0E]"
                >
                  GitHub Repository
                </a>
              </li>
              <li>
                <a
                  href={`${REPO_URL}/pulls`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#0E0E0E]"
                >
                  Pull Requests
                </a>
              </li>
              <li>
                <a
                  href={PROFILE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#0E0E0E]"
                >
                  @pius-code
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-meta text-[#8A8A86]">Policies</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#4A4A48]">
              <li>
                <Link href="/dmca" className="hover:text-[#0E0E0E]">
                  DMCA
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#0E0E0E]">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/report" className="hover:text-[#0E0E0E]">
                  Report Content
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Educational Notice & Copyright */}
        <div className="mt-12 flex flex-col justify-between gap-4 border-t border-[rgba(14,14,14,0.08)] py-6 text-[12px] text-[#4A4A48] sm:flex-row sm:items-center">
          <p className="max-w-[64ch]">
            Educational &amp; personal media only. Juvies does not host,
            provide, or endorse copyrighted films or shows.
          </p>
          <p className="font-meta shrink-0">© JUVIES · BY @PIUS-CODE</p>
        </div>
      </div>

      {/* Clear Oversized Editorial Wordmark */}
      <div
        aria-hidden="true"
        className="relative z-10 overflow-hidden px-[clamp(16px,4vw,48px)] pt-6 pb-8 select-none sm:pt-10 sm:pb-12"
      >
        <p className="font-editorial text-center text-[clamp(4.5rem,18vw,14rem)] leading-[0.92] tracking-[-0.04em] text-[#0E0E0E]/90">
          Juvies<span className="text-[#FF6B3D]">°</span>
        </p>
      </div>
    </footer>
  );
}
