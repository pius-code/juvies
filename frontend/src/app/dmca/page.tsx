"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, ShieldAlert } from "lucide-react";
import { Footer } from "@/components/Footer";
import { apiUrl } from "@/lib/api";

export default function DmcaPage() {
  const [contactEmail, setContactEmail] = useState<string>("admin@example.com");

  useEffect(() => {
    fetch(apiUrl("/api/config/legal"))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { admin_contact_email?: string } | null) => {
        if (data?.admin_contact_email) {
          setContactEmail(data.admin_contact_email);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7] text-[#16131A]">
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-14 max-w-[900px] items-center justify-between rounded-3xl border border-black/[0.06] bg-[#F0F4FA]/95 px-4 shadow-[0_4px_20px_rgba(22,19,26,0.06)] backdrop-blur-xl">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-[#16131A] transition-colors hover:bg-black/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            <ArrowLeft className="h-4 w-4 text-[#F44708]" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-semibold text-[#5E5A66]">Legal</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[900px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <article className="space-y-6 rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-6 shadow-[0_4px_20px_rgba(22,19,26,0.04)] sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F44708]/10 text-[#F44708]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#16131A]">
                Copyright Disclaimer &amp; Takedown Policy
              </h1>
              <p className="text-xs text-[#5E5A66]">DMCA &amp; Content Removal</p>
            </div>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-[#5E5A66]">
            <h2 className="font-display text-base font-semibold text-[#16131A]">
              1. Indexer &amp; Storage Architecture
            </h2>
            <p>
              This web application is a personal media interface that indexes metadata and streams user-uploaded files via third-party cloud storage APIs.{" "}
              <strong className="font-semibold text-[#16131A]">
                No video files are hosted or stored on the application server.
              </strong>{" "}
              All trademarks, posters, and media remain the property of their respective owners.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#5E5A66]">
            <h2 className="font-display text-base font-semibold text-[#16131A]">
              2. Uploader Restrictions
            </h2>
            <p>
              Channel uploaders are strictly prohibited from uploading copyrighted commercial films, television shows, or unauthorized media they do not own or hold distribution rights to.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-[#5E5A66]">
            <h2 className="font-display text-base font-semibold text-[#16131A]">
              3. Takedown Notice Procedure (24-Hour Removal)
            </h2>
            <p>
              If any copyrighted material is accidentally indexed or uploaded, rights holders or visitors may submit a removal request via the{" "}
              <Link href="/report" className="font-semibold text-[#F44708] underline underline-offset-2">
                Report Content form
              </Link>{" "}
              or by emailing{" "}
              <a
                href={`mailto:${contactEmail}`}
                className="inline-flex items-center gap-1 font-semibold text-[#16131A] underline underline-offset-2 hover:text-[#F44708]"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {contactEmail}
              </a>{" "}
              with the video title or URL and proof of ownership. Verified content will be permanently removed from the index and underlying storage within{" "}
              <strong className="font-semibold text-[#16131A]">24 hours</strong>.
            </p>
          </section>

          <div className="pt-2">
            <Link
              href="/report"
              className="inline-flex items-center gap-2 rounded-full bg-[#F44708] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
            >
              Submit a Takedown Report
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
