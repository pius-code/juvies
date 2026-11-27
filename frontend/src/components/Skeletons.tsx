export function CatalogSkeleton() {
  return (
    <main id="main-content" className="flex-1">
      <div className="mx-auto max-w-[1320px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="h-[340px] w-full animate-pulse rounded-2xl bg-[#E5E5EA] sm:h-[400px] lg:h-[430px]" />
      </div>

      <div className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 w-56 shrink-0 animate-pulse rounded-xl bg-[#E5E5EA] sm:w-64"
            />
          ))}
        </div>
      </div>

      {Array.from({ length: 2 }).map((_, rowIdx) => (
        <section key={rowIdx} className="mx-auto max-w-[1320px] space-y-3 px-4 pt-8 sm:px-6 lg:px-8">
          <div className="h-5 w-32 animate-pulse rounded bg-[#E5E5EA]" />
          <div className="flex gap-3.5 overflow-hidden">
            {Array.from({ length: 7 }).map((_, cardIdx) => (
              <div key={cardIdx} className="w-[144px] shrink-0 sm:w-[164px] lg:w-[184px]">
                <div className="aspect-[2/3] w-full animate-pulse rounded-xl bg-[#E5E5EA]" />
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

export function DetailSkeleton() {
  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-[1320px] flex-1 space-y-10 px-4 pt-8 pb-16 sm:px-6 lg:px-8"
    >
      <div className="animate-pulse rounded-2xl border border-black/[0.06] bg-white p-6 sm:p-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-end">
          <div className="aspect-[2/3] w-40 shrink-0 rounded-xl bg-[#E5E5EA] sm:w-48" />
          <div className="flex-1 space-y-4">
            <div className="h-10 w-2/3 rounded-lg bg-[#E5E5EA]" />
            <div className="flex gap-2">
              <div className="h-5 w-16 rounded bg-[#E5E5EA]" />
              <div className="h-5 w-20 rounded bg-[#E5E5EA]" />
            </div>
            <div className="h-4 w-full max-w-2xl rounded bg-[#E5E5EA]" />
            <div className="h-4 w-4/5 max-w-xl rounded bg-[#E5E5EA]" />
          </div>
        </div>
      </div>
    </main>
  );
}
