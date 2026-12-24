import { Skeleton } from '@/components/ui/skeleton';

/** Mirrors the full-width non-standard editorial ledger while loading. */
export default function NonStandardLoading() {
  return (
    <div className="w-full pb-20 space-y-8" aria-busy role="status" aria-label="Loading non-standard categories">
      <span className="sr-only">Loading non-standard categories…</span>

      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-3">
          <Skeleton className="h-3.5 w-48 rounded" />
          <Skeleton className="h-11 w-80 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-full max-w-lg rounded" />
          <Skeleton className="h-[3px] w-full max-w-md rounded-full" />
        </div>
        <div className="lg:col-span-4 flex items-center gap-6">
          <Skeleton className="h-12 w-20 rounded" />
          <Skeleton className="h-12 w-20 rounded" />
        </div>
      </header>

      <div className="flex flex-col md:flex-row justify-between gap-4 pb-3 border-b border-border">
        <div className="flex items-center gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-20 rounded" />
          ))}
        </div>
        <Skeleton className="h-8 w-full md:w-72 rounded-md" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="p-5 rounded-xl border border-border bg-card space-y-4">
            <div className="flex justify-between items-center">
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="size-8 rounded-full" />
            </div>
            <Skeleton className="h-6 w-3/4 rounded" />
            <Skeleton className="h-3.5 w-full rounded" />
            <Skeleton className="h-4 w-full rounded mt-4" />
          </div>
        ))}
      </div>
    </div>
  );
}
