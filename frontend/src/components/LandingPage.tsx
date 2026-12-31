"use client";

import { useState } from "react";
import { SmoothScrollProvider } from "./landing/MotionPrimitives";
import { ClipPathMobileDrawer, EditorialNav } from "./landing/EditorialNav";
import { EditorialHero } from "./landing/EditorialHero";
import {
  AiAgentPromptSection,
  ArchitectureBento,
  CinematicSection,
  FieldNotesQuotes,
  FinalCtaAndFooter,
  HostingOptionsSection,
  StackMarquee,
  StickyHowItWorks,
} from "./landing/EditorialSections";

export function LandingPage() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <SmoothScrollProvider>
      <div
        className={`landing-editorial relative min-h-screen overflow-x-clip ${
          mobileOpen ? "ed-nav-open" : ""
        }`}
      >
        {/* Mobile Underlying Clip-Path Navigation (Principle 3) */}
        <ClipPathMobileDrawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />

        {/* Main Page Shell */}
        <div className="ed-page-shell relative z-40 min-h-screen bg-[#F6F5F2]">
          <EditorialNav
            mobileOpen={mobileOpen}
            onToggleMobile={() => setMobileOpen((prev) => !prev)}
          />

          <main id="main-content">
            <EditorialHero />
            <StackMarquee />
            <ArchitectureBento />
            <StickyHowItWorks />
            <CinematicSection />
            <FieldNotesQuotes />
            <AiAgentPromptSection />
            <HostingOptionsSection />
          </main>

          <FinalCtaAndFooter />
        </div>
      </div>
    </SmoothScrollProvider>
  );
}
