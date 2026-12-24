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
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 md:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter by question, company, or tag..."
            className="w-full h-9 pl-8 pr-4 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-emerald-500/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleDrillMode}
            className={cn(
              'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-mono border transition-colors cursor-pointer',
              isDrillMode
                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'border-border text-muted-foreground hover:text-foreground'
            )}
          >
            <Eye className="size-3.5" />
            <span>Self-Test Mode: {isDrillMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleAll(true)}
            className="h-9 px-3 rounded-full border border-border text-xs font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            Expand all
          </button>
          <button
            type="button"
            onClick={() => onToggleAll(false)}
            className="h-9 px-3 rounded-full border border-border text-xs font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            Collapse
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All (${totalCount})` },
            { id: 'due', label: 'Due' },
            { id: 'bookmarked', label: 'Starred' },
          ] as const
        ).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onScopeChange(s.id)}
            className={cn(
              'text-[11px] font-mono px-3 py-1 rounded-full border transition-colors cursor-pointer',
              scopeFilter === s.id
                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'border-border text-muted-foreground hover:text-foreground'
            )}
          >
            {s.label}
          </button>
        ))}

        <span className="h-4 w-px bg-border mx-1" aria-hidden />

        {(['Easy', 'Medium', 'Hard'] as const).map((diff) => (
          <button
            key={diff}
            type="button"
            onClick={() => onDifficultyChange(selectedDifficulty === diff ? null : diff)}
            className={cn(
              'text-[11px] font-mono px-2.5 py-1 rounded-full border transition-colors cursor-pointer',
              selectedDifficulty === diff
                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'border-border text-muted-foreground hover:text-foreground'
            )}
          >
            {diff}
          </button>
        ))}

        {allTags.slice(0, 8).map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTagChange(selectedTag === tag ? null : tag)}
            className={cn(
              'text-[11px] font-mono px-2.5 py-1 rounded-full border transition-colors cursor-pointer',
              selectedTag === tag
                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'border-border text-muted-foreground hover:text-foreground'
            )}
          >
            #{tag}
          </button>
        ))}
      </div>
    </div>
  );
}
