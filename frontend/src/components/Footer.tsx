import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-black/[0.06] bg-[#FAFAFA]/70">
      <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-3 px-4 py-5 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <p className="max-w-2xl text-[12px] leading-relaxed text-[#5E5A66]">
          Private media index &amp; player. No video files are stored on this server. All trademarks, posters, and media belong to their respective owners.
        </p>

        <nav
          aria-label="Legal and policy links"
          className="flex shrink-0 flex-wrap items-center justify-center gap-3 text-[12px] font-medium text-[#5E5A66]"
        >
          <Link
            href="/dmca"
            className="rounded transition-colors duration-150 hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            Copyright &amp; Takedown
          </Link>
          <span aria-hidden="true" className="text-[#8A8694]">·</span>
          <Link
            href="/privacy"
            className="rounded transition-colors duration-150 hover:text-[#16131A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            Privacy Policy
          </Link>
          <span aria-hidden="true" className="text-[#8A8694]">·</span>
          <Link
            href="/report"
            className="rounded transition-colors duration-150 hover:text-[#F44708] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F44708]"
          >
            Report Content
          </Link>
        </nav>
      </div>
    </footer>
  );
}
