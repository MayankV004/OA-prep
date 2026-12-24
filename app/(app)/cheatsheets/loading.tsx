import { Skeleton } from '@/components/ui/skeleton';

/** Mirrors the full-width cheat sheets hairline ledger while loading. */
export default function CheatsheetsLoading() {
  return (
    <div className="w-full pb-20 space-y-8" aria-busy role="status" aria-label="Loading cheat sheets">
      <span className="sr-only">Loading cheat sheets…</span>

      <header className="pt-2 pb-8 border-b border-border space-y-3">
        <Skeleton className="h-3.5 w-36 rounded" />
        <Skeleton className="h-11 w-72 max-w-full rounded-lg" />
        <Skeleton className="h-4 w-full max-w-lg rounded" />
      </header>

      <div className="space-y-4 pb-5 border-b border-border">
        <div className="flex flex-col sm:flex-row justify-between gap-3">
          <Skeleton className="h-9 w-full sm:max-w-md rounded-md" />
          <Skeleton className="h-4 w-24 rounded" />
        </div>
        <div className="flex items-center gap-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-20 rounded-full shrink-0" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="p-5 rounded-xl border border-border bg-card space-y-4">
            <Skeleton className="h-3.5 w-20 rounded" />
            <Skeleton className="h-6 w-3/4 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-2/3 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
