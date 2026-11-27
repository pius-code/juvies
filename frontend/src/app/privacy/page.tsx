import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { Footer } from "@/components/Footer";

export default function PrivacyPage() {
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
          <span className="text-xs font-semibold text-[#5E5A66]">Privacy</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[900px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <article className="space-y-6 rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-6 shadow-[0_4px_20px_rgba(22,19,26,0.04)] sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F44708]/10 text-[#F44708]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#16131A]">
                Privacy Policy
              </h1>
              <p className="text-xs text-[#5E5A66]">Minimal Data &amp; Zero Ad Tracking</p>
            </div>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-[#5E5A66]">
            <h2 className="font-display text-base font-semibold text-[#16131A]">
              1. Minimal Data Collected
            </h2>
            <p>
              We collect only the minimum information required to operate this service securely:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Authentication session cookies (<code className="rounded bg-black/[0.06] px-1 py-0.5 text-xs">HttpOnly</code>) when login is enabled.</li>
              <li>Basic server access logs (IP address, user-agent, and timestamp) used strictly for rate-limiting and security.</li>
              <li>Voluntary contact details submitted through the <Link href="/report" className="font-semibold text-[#F44708] underline underline-offset-2">/report</Link> form.</li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#5E5A66]">
            <h2 className="font-display text-base font-semibold text-[#16131A]">
              2. Third-Party Data Requests
            </h2>
            <p>
              Movie and show artwork and descriptions are loaded from The Movie Database (TMDB) API. Video streams are relayed from Telegram servers without tracking viewer watch history for third-party advertising.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#5E5A66]">
            <h2 className="font-display text-base font-semibold text-[#16131A]">
              3. No Data Sale or Sharing
            </h2>
            <p>
              No personal data is sold, rented, or shared with marketers or third-party advertisers.
            </p>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}
