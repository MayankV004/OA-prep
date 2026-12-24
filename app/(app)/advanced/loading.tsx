import { Skeleton } from '@/components/ui/skeleton';

/** Mirrors the full-width Advanced Topics hairline ledger while loading. */
export default function AdvancedLoading() {
  return (
    <div className="w-full pb-20 space-y-8" aria-busy role="status" aria-label="Loading advanced topics">
      <span className="sr-only">Loading advanced topics…</span>

      <header className="pt-2 pb-8 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3">
          <Skeleton className="h-3.5 w-36 rounded" />
          <Skeleton className="h-11 w-72 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-full max-w-lg rounded" />
        </div>
        <Skeleton className="h-9 w-full lg:w-72 rounded-md" />
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-5 rounded-xl border border-border bg-card space-y-4">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-6 w-3/4 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-2/3 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
