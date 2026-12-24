import { Skeleton } from '@/components/ui/skeleton';

/** Mirrors the CP editorial ledger layout while data loads. */
export default function CPLoading() {
  return (
    <div className="max-w-7xl mx-auto w-full pb-20 space-y-10" aria-busy role="status" aria-label="Loading competitive programming hub">
      <span className="sr-only">Loading competitive programming hub…</span>

      <header className="pt-2 pb-8 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3">
          <Skeleton className="h-3.5 w-52 rounded" />
          <Skeleton className="h-11 w-80 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-full max-w-lg rounded" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-32 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-8 border-b border-border">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-3 w-24 rounded" />
            <Skeleton className="h-10 w-20 rounded-lg" />
            <Skeleton className="h-3 w-32 rounded" />
          </div>
        ))}
      </div>

      <Skeleton className="h-7 w-full rounded" />
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-[360px] w-full rounded-xl" />
    </div>
  );
}
