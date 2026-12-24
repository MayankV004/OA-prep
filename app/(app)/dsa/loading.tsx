import { Skeleton } from '@/components/ui/skeleton';

/** Mirrors the DSA editorial ledger layout while patterns load. */
export default function DSALoading() {
  return (
    <div className="w-full pb-20 space-y-8" aria-busy role="status" aria-label="Loading DSA patterns">
      <span className="sr-only">Loading DSA patterns…</span>

      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-3">
          <Skeleton className="h-3.5 w-44 rounded" />
          <Skeleton className="h-11 w-80 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-full max-w-lg rounded" />
        </div>
        <div className="lg:col-span-4 space-y-2">
          <Skeleton className="h-3 w-28 rounded" />
          <Skeleton className="h-5 w-44 rounded" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </header>

      <div className="space-y-4">
        <div className="flex flex-col md:flex-row justify-between gap-4 pb-3 border-b border-border">
          <div className="flex items-center gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-20 rounded" />
            ))}
          </div>
          <Skeleton className="h-8 w-full md:w-72 rounded-md" />
        </div>
        <div className="flex items-center gap-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-24 rounded-full" />
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-5 rounded-xl border border-border bg-card space-y-4">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="h-3.5 w-8 rounded" />
            </div>
            <Skeleton className="h-6 w-3/4 rounded" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-32 rounded" />
              <Skeleton className="h-3 w-24 rounded" />
            </div>
            <Skeleton className="h-4 w-full rounded mt-4" />
          </div>
        ))}
      </div>
    </div>
  );
}
