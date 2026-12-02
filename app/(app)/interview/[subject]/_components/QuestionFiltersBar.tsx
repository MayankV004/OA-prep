'use client';

import { Eye, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuestionFiltersBarProps {
  totalCount: number;
  searchQuery: string;
  selectedDifficulty: string | null;
  selectedTag: string | null;
  scopeFilter: 'all' | 'due' | 'bookmarked';
  isDrillMode: boolean;
  allTags: string[];
  onSearchChange: (val: string) => void;
  onDifficultyChange: (diff: string | null) => void;
  onTagChange: (tag: string | null) => void;
  onScopeChange: (scope: 'all' | 'due' | 'bookmarked') => void;
  onToggleDrillMode: () => void;
  onToggleAll: (expand: boolean) => void;
}

export function QuestionFiltersBar({
  totalCount,
  searchQuery,
  selectedDifficulty,
  selectedTag,
  scopeFilter,
  isDrillMode,
  allTags,
  onSearchChange,
  onDifficultyChange,
  onTagChange,
  onScopeChange,
  onToggleDrillMode,
  onToggleAll,
}: QuestionFiltersBarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter by question, company, tag, or answer..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-card/80 border border-border/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/10 transition-all shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleDrillMode}
            className={cn(
              'flex items-center gap-2 h-10 px-3.5 rounded-xl text-xs font-semibold border transition-all shadow-2xs cursor-pointer',
              isDrillMode
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                : 'border-border/40 bg-card/70 text-muted-foreground hover:text-foreground'
            )}
          >
            <Eye className="size-3.5" />
            <span>Self-Test Mode: {isDrillMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleAll(true)}
            className="h-10 px-3 rounded-xl border border-border/40 bg-card/70 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => onToggleAll(false)}
            className="h-10 px-3 rounded-xl border border-border/40 bg-card/70 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Collapse
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <div className="flex items-center gap-1 pr-2 border-r border-border/40">
          <button
            type="button"
            onClick={() => onScopeChange('all')}
            className={cn(
              'text-2xs font-mono px-2.5 py-1 rounded-lg border transition-all',
              scopeFilter === 'all'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400 font-bold'
                : 'border-border/40 bg-card/60 text-muted-foreground hover:text-foreground'
            )}
          >
            All ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => onScopeChange('due')}
            className={cn(
              'text-2xs font-mono px-2.5 py-1 rounded-lg border transition-all',
              scopeFilter === 'due'
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-400 font-bold'
                : 'border-border/40 bg-card/60 text-muted-foreground hover:text-foreground'
            )}
          >
            Due
          </button>
          <button
            type="button"
            onClick={() => onScopeChange('bookmarked')}
            className={cn(
              'text-2xs font-mono px-2.5 py-1 rounded-lg border transition-all',
              scopeFilter === 'bookmarked'
                ? 'border-yellow-500/40 bg-yellow-500/15 text-yellow-400 font-bold'
                : 'border-border/40 bg-card/60 text-muted-foreground hover:text-foreground'
            )}
          >
            Starred
          </button>
        </div>

        <div className="flex items-center gap-1 pr-2 border-r border-border/40">
          {(['Easy', 'Medium', 'Hard'] as const).map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => onDifficultyChange(selectedDifficulty === diff ? null : diff)}
              className={cn(
                'text-2xs font-mono px-2 py-0.5 rounded-md border transition-all',
                selectedDifficulty === diff
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400 font-bold'
                  : 'border-border/40 bg-card/60 text-muted-foreground hover:text-foreground'
              )}
            >
              {diff}
            </button>
          ))}
        </div>

        {allTags.slice(0, 8).map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTagChange(selectedTag === tag ? null : tag)}
            className={cn(
              'text-2xs font-mono px-2 py-0.5 rounded-md border transition-all',
              selectedTag === tag
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400 font-bold'
                : 'border-border/30 bg-card/40 text-muted-foreground hover:text-foreground'
            )}
          >
            #{tag}
          </button>
        ))}
      </div>
    </div>
  );
}
