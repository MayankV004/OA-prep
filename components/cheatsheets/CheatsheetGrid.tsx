import { Plus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { CheatsheetCard } from './CheatsheetCard';
import type { Cheatsheet } from '@/types/cheatsheet';

interface CheatsheetGridProps {
  cheatsheets: Cheatsheet[];
  isLoading: boolean;
  searchQuery: string;
  selectedTag: string;
  isAdmin: boolean;
  onNewClick: () => void;
  onResetFilters?: () => void;
}

export function CheatsheetGrid({
  cheatsheets,
  isLoading,
  searchQuery,
  selectedTag,
  isAdmin,
  onNewClick,
  onResetFilters,
}: CheatsheetGridProps) {
  if (isLoading) {
    return (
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
    );
  }

  if (cheatsheets.length === 0) {
    return (
      <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            {searchQuery || selectedTag ? 'No matching cheat sheets' : 'No cheat sheets yet'}
          </p>
          <p className="text-xs text-muted-foreground">
            {searchQuery || selectedTag
              ? 'Try clearing your search or tag filter.'
              : 'Quick-reference syntax guides will appear here.'}
          </p>
        </div>

        {searchQuery || selectedTag ? (
          onResetFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
            >
              Reset filters
            </button>
          ) : null
        ) : isAdmin ? (
          <button
            type="button"
            onClick={onNewClick}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit shrink-0 cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>New sheet</span>
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {cheatsheets.map((sheet, idx) => (
        <CheatsheetCard key={sheet._id} sheet={sheet} index={idx} />
      ))}
    </div>
  );
}
