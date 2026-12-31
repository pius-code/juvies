import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { CatalogClient } from "@/components/CatalogClient";
import { CatalogSkeleton } from "@/components/Skeletons";

export default function WebAppPage() {
  return (
    <>
      <div className="border-b border-[#F44708]/20 bg-[#16131A] px-4 py-2 text-center text-xs text-white/80">
        <span className="inline-flex flex-wrap items-center justify-center gap-2">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#FAA613]" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-white">Educational Demo Only:</strong>{" "}
            Juvies does not host copyrighted media. Built strictly for personal videos &amp; learning.
          </span>
          <Link
            href="/"
            className="font-semibold text-[#FAA613] underline underline-offset-2 hover:text-white"
          >
            Back to Setup Guide
          </Link>
        </span>
      </div>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogClient />
      </Suspense>
    </>
  );
}
