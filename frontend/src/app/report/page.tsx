"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Flag, Loader2 } from "lucide-react";
import { Footer } from "@/components/Footer";
import { apiUrl } from "@/lib/api";

const REASONS = [
  "Copyright Infringement (DMCA)",
  "Unauthorized Personal Media",
  "Broken or Incorrect Metadata",
  "Other",
];

export default function ReportPage() {
  const [videoIdOrUrl, setVideoIdOrUrl] = useState("");
  const [reason, setReason] = useState(REASONS[0]);
  const [reporterEmail, setReporterEmail] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(apiUrl("/api/reports"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          video_id_or_url: videoIdOrUrl,
          reason,
          reporter_email: reporterEmail,
          details,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { detail?: string } | null;
        throw new Error(body?.detail || `Failed to submit report (${res.status})`);
      }

      const data = (await res.json()) as { id: number };
      setSubmittedId(data.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      setSubmitting(false);
    }
  };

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
          <span className="text-xs font-semibold text-[#5E5A66]">Takedown &amp; Report</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[680px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-6 shadow-[0_4px_20px_rgba(22,19,26,0.04)] sm:p-9">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F44708]/10 text-[#F44708]">
              <Flag className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#16131A]">
                Report Content
              </h1>
              <p className="text-xs text-[#5E5A66]">
                Submit a DMCA takedown or content removal request
              </p>
            </div>
          </div>

          {submittedId !== null ? (
            <div aria-live="polite" className="space-y-4 rounded-xl border border-[#688E26]/30 bg-[#688E26]/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#4A661B]" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#16131A]">
                  Report #{submittedId} Received
                </h2>
                <p className="text-sm text-[#5E5A66]">
                  The administrator has been notified immediately. Verified takedown requests are processed within 24 hours.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-[#F44708] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Return Home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-[#F44708]/30 bg-[#F44708]/10 p-3 text-sm text-[#C23605]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="video_id_or_url" className="block text-xs font-semibold text-[#16131A]">
                  Video ID, Title, or URL
                </label>
                <input
                  id="video_id_or_url"
                  name="video_id_or_url"
                  type="text"
                  required
                  autoComplete="off"
                  value={videoIdOrUrl}
                  onChange={(e) => setVideoIdOrUrl(e.target.value)}
                  placeholder="e.g. /title/6 or Title Name…"
                  className="h-10 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-sm text-[#16131A] placeholder:text-[#8A8694] focus:border-[#F44708] focus-visible:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reason" className="block text-xs font-semibold text-[#16131A]">
                  Reason
                </label>
                <select
                  id="reason"
                  name="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-sm text-[#16131A] focus:border-[#F44708] focus-visible:outline-none"
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reporter_email" className="block text-xs font-semibold text-[#16131A]">
                  Your Email
                </label>
                <input
                  id="reporter_email"
                  name="reporter_email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="name@example.com…"
                  className="h-10 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-sm text-[#16131A] placeholder:text-[#8A8694] focus:border-[#F44708] focus-visible:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="details" className="block text-xs font-semibold text-[#16131A]">
                  Details &amp; Proof of Ownership
                </label>
                <textarea
                  id="details"
                  name="details"
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Provide details or links verifying ownership…"
                  className="w-full rounded-xl border border-black/[0.1] bg-white p-3.5 text-sm text-[#16131A] placeholder:text-[#8A8694] focus:border-[#F44708] focus-visible:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F44708] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? "Submitting…" : "Submit Report"}
              </button>
            </form>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
