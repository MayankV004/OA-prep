'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, ListChecks } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { cn } from '@/lib/utils';
import { adminQueries } from '@/lib/queries/admin';

interface Problem {
  _id: string;
  title: string;
  url?: string;
  difficulty: string;
  kind: string;
  pattern?: string;
  bucket?: string;
  platform?: string;
  createdAt: string;
}

interface PatternOption {
  slug: string;
  title: string;
}

function relative(value?: string) {
  if (!value) return '—';
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return '—';
  }
}

export default function AdminProblemsPage() {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState('all');
  const [patternFilter, setPatternFilter] = useState('all');
  const [missingUrlOnly, setMissingUrlOnly] = useState(false);

  const { data: patternsData } = useQuery(
    adminQueries.patterns<{ data?: PatternOption[] }>()
  );
  const patternOptions = patternsData?.data ?? [];

  const { data, isLoading, error } = useQuery(
    adminQueries.problems<{ data: Problem[] }>({
      search,
      kind: kindFilter,
      pattern: patternFilter,
    })
  );

  const allProblems = data?.data || [];
  const problems = missingUrlOnly ? allProblems.filter((p) => !p.url) : allProblems;
  const missingUrlCount = allProblems.filter((p) => !p.url).length;

  const columns: Column<Problem>[] = [
    {
      id: 'title',
      header: 'Problem',
      primary: true,
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-xs font-semibold text-foreground" title={row.title}>
            {row.title}
          </span>
          {row.url ? (
            <a
              href={row.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${row.title}`}
              className="text-muted-foreground hover:text-emerald-500 transition-colors shrink-0"
            >
              <ExternalLink className="size-3.5" />
            </a>
          ) : (
            <span className="text-[10px] font-mono uppercase text-amber-600 dark:text-amber-400 shrink-0">
              No URL
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'difficulty',
      header: 'Difficulty',
      sortValue: (row) => row.difficulty,
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.difficulty?.toLowerCase() === 'easy'
              ? 'text-emerald-600 dark:text-emerald-400'
              : row.difficulty?.toLowerCase() === 'hard'
                ? 'text-rose-500'
                : 'text-amber-600 dark:text-amber-400'
          )}
        >
          {row.difficulty || 'Unrated'}
        </span>
      ),
    },
    {
      id: 'kind',
      header: 'Kind / Track',
      hideBelow: 'lg',
      sortValue: (row) => row.kind,
      cell: (row) => (
        <div className="font-mono text-xs flex items-baseline gap-2 min-w-0">
          <span className="uppercase text-[10px] text-foreground">{row.kind}</span>
          <span className="text-[11px] text-muted-foreground truncate">
            {row.pattern || row.bucket || row.platform || '—'}
          </span>
        </div>
      ),
    },
    {
      id: 'createdAt',
      header: 'Added',
      hideBelow: 'md',
      sortValue: (row) => row.createdAt ?? null,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Problems Catalog
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Unified repository across live DSA patterns, non-standard OA challenges, and competitive programming tracks.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs font-mono shrink-0">
          <div>
            <span className="text-muted-foreground block text-[10px] uppercase tracking-wider">
              Shown
            </span>
            <span className="text-lg font-bold tabular-nums text-foreground">
              {problems.length}
            </span>
          </div>
          {missingUrlCount > 0 && (
            <button
              type="button"
              onClick={() => setMissingUrlOnly((v) => !v)}
              className={cn(
                'pl-6 border-l border-border text-left cursor-pointer',
                missingUrlOnly && 'opacity-100'
              )}
            >
              <span className="text-amber-600 dark:text-amber-400 block text-[10px] uppercase tracking-wider">
                Missing URL
              </span>
              <span className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {missingUrlCount}
              </span>
            </button>
          )}
        </div>
      </header>

      <DataTable
        data={problems}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search all problems by title…"
        emptyTitle="No problems found"
        emptyDescription="Try adjusting search or category filters."
        emptyIcon={ListChecks}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by kind"
              value={kindFilter}
              onChange={(e) => {
                setKindFilter(e.target.value);
                if (e.target.value !== 'pattern' && e.target.value !== 'all') {
                  setPatternFilter('all');
                }
              }}
              className="h-9 rounded-md border border-border bg-surface-sunken/40 px-3 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70 cursor-pointer"
            >
              <option value="all">All kinds</option>
              <option value="pattern">Pattern DSA</option>
              <option value="nonstandard">Non-standard</option>
              <option value="cp">Competitive prog.</option>
            </select>

            {(kindFilter === 'all' || kindFilter === 'pattern') && (
              <select
                aria-label="Filter by pattern"
                value={patternFilter}
                onChange={(e) => setPatternFilter(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface-sunken/40 px-3 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70 cursor-pointer"
              >
                <option value="all">All Patterns ({patternOptions.length})</option>
                {patternOptions.map((pat) => (
                  <option key={pat.slug} value={pat.slug}>
                    {pat.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        }
        pageSize={25}
        exportable
        exportFilename="bigo_complete_problems_catalog"
        columnVisibility
      />
    </div>
  );
}
