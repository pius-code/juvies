import { Suspense } from "react";
import { BrowseCatalogClient } from "@/components/BrowseCatalogClient";
import { CatalogSkeleton } from "@/components/Skeletons";

export default function BrowsePage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <BrowseCatalogClient />
    </Suspense>
  );
}
