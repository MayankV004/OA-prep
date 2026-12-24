import { Skeleton } from '@/components/ui/skeleton';

/**
 * Loading skeleton matching the Split Candidate Dossier layout.
 */
export default function ProfileLoading() {
  return (
    <div
      className="w-full pb-20"
      aria-busy
      role="status"
      aria-label="Loading candidate dossier"
    >
      <span className="sr-only">Loading candidate dossier…</span>

      <div className="grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] xl:grid-cols-[348px_minmax(0,1fr)] border-t border-border">
        {/* Left Dossier Spine Skeleton */}
        <aside className="py-6 lg:py-8 lg:pr-8 lg:border-r border-b lg:border-b-0 border-border space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-4 w-20 rounded" />
          </div>

          <div className="flex items-center gap-4">
            <Skeleton className="size-16 sm:size-20 rounded-full shrink-0" />
            <div className="space-y-2 flex-1 min-w-0">
              <Skeleton className="h-6 w-36 rounded" />
              <Skeleton className="h-3 w-44 rounded" />
            </div>
          </div>

          <Skeleton className="h-5 w-32 rounded" />
          <Skeleton className="h-12 w-full rounded" />

          <div className="pt-4 border-t border-border flex items-center gap-4">
            <Skeleton className="size-20 rounded-full shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-7 w-16 rounded" />
              <Skeleton className="h-3 w-24 rounded" />
            </div>
          </div>

          <div className="grid grid-cols-2 border-y border-border divide-x divide-border">
            <div className="py-3 pr-3 space-y-1">
              <Skeleton className="h-3 w-12 rounded" />
              <Skeleton className="h-5 w-8 rounded" />
            </div>
            <div className="py-3 pl-3 space-y-1">
              <Skeleton className="h-3 w-12 rounded" />
              <Skeleton className="h-5 w-8 rounded" />
            </div>
          </div>

          <div className="space-y-2">
            <Skeleton className="h-8 w-full rounded" />
            <Skeleton className="h-8 w-full rounded" />
          </div>
        </aside>

        {/* Right Workspace Skeleton */}
        <main className="py-6 lg:py-8 lg:pl-9 xl:pl-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <Skeleton className="h-10 w-64 rounded" />
            <Skeleton className="h-9 w-36 rounded-md" />
          </div>

          <div className="flex items-center gap-6 border-b border-border pb-3 overflow-hidden">
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-4 w-44 rounded" />
            <Skeleton className="h-4 w-36 rounded" />
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 border border-border rounded-lg divide-y xl:divide-y-0 divide-x divide-border">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-5 space-y-2">
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-7 w-16 rounded" />
                <Skeleton className="h-[3px] w-full rounded-full" />
              </div>
            ))}
          </div>

          <Skeleton className="h-56 w-full rounded-lg" />
        </main>
      </div>
    </div>
  );
}
