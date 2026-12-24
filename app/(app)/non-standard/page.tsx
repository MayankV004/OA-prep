'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowUpRight, Search, X } from 'lucide-react';

import { problemQueries } from '@/lib/queries/problems';
import { cn } from '@/lib/utils';
import { getNonStandardCategories } from '@/lib/non-standard-dsa';

function ProgressRing({
  pct,
  size = 34,
  stroke = 2.5,
  completed = false,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  completed?: boolean;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`${pct}% mastered`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-emerald-500/15 dark:stroke-emerald-500/20"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="stroke-emerald-500 transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span
        className={cn(
          'absolute font-mono text-[9px] font-semibold tabular-nums',
          completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
        )}
      >
        {completed ? '✓' : pct}
      </span>
    </span>
  );
}

export default function NonStandardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<'all' | 'in-progress' | 'mastered' | 'unstarted'>('all');

  const categories = useMemo(() => getNonStandardCategories(), []);

  const { data: progress = [] } = useQuery({
    ...problemQueries.progressStats('nonstandard'),
    staleTime: 15_000,
  });

  const statsMap = useMemo(
    () => Object.fromEntries(progress.map((p) => [p.group, p])),
    [progress]
  );

  const fallbackTotal = useMemo(
    () => categories.reduce((acc, c) => acc + c.problemCount, 0),
    [categories]
  );

  const totalCompleted = useMemo(
    () => progress.reduce((acc, curr) => acc + curr.completed, 0),
    [progress]
  );

  const totalProblems = useMemo(
    () => progress.reduce((acc, curr) => acc + curr.total, 0) || fallbackTotal,
    [progress, fallbackTotal]
  );

  const overallProgress =
    totalProblems > 0 ? Math.round((totalCompleted / totalProblems) * 100) : 0;

  const masteredCount = useMemo(
    () =>
      categories.filter((cat) => {
        const stat = statsMap[cat.category];
        return stat && stat.total > 0 && stat.completed >= stat.total;
      }).length,
    [categories, statsMap]
  );

  const inProgressCount = useMemo(
    () =>
      categories.filter((cat) => {
        const stat = statsMap[cat.category];
        return stat && stat.completed > 0 && stat.completed < stat.total;
      }).length,
    [categories, statsMap]
  );

  const unstartedCount = Math.max(0, categories.length - masteredCount - inProgressCount);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return categories.filter((cat) => {
      const matchesSearch =
        !q ||
        cat.shortName.toLowerCase().includes(q) ||
        cat.category.toLowerCase().includes(q) ||
        cat.note.toLowerCase().includes(q);
      if (!matchesSearch) return false;

      const stat = statsMap[cat.category] ?? { total: cat.problemCount, completed: 0 };
      const isMastered = stat.total > 0 && stat.completed >= stat.total;
      const isInProgress = stat.completed > 0 && stat.completed < stat.total;
      const isUnstarted = stat.completed === 0;

      if (selectedTag === 'mastered') return isMastered;
      if (selectedTag === 'in-progress') return isInProgress;
      if (selectedTag === 'unstarted') return isUnstarted;
      return true;
    });
  }, [categories, searchQuery, selectedTag, statsMap]);

  const hasFilters = searchQuery !== '' || selectedTag !== 'all';

  return (
    <div className="w-full pb-20 space-y-8">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>{categories.length} categories</span>
            </span>
            <span className="text-border">·</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {totalCompleted} / {totalProblems} solved ({overallProgress}%)
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Non-standard DSA.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
            Ad-hoc, constructive, geometric, and mathematical insight problems that test first-principles reasoning beyond fixed templates.
          </p>
          <div className="pt-1 max-w-md">
            <div className="h-[3px] w-full rounded-full bg-emerald-500/15 overflow-hidden">
              <div
                style={{ width: `${overallProgress}%` }}
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 lg:border-l lg:border-border/70 lg:pl-8 flex items-center gap-6 font-mono">
          <div>
            <span className="block text-[11px] text-muted-foreground">Mastered</span>
            <span className="font-display text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
              {masteredCount}
            </span>
          </div>
          <div className="border-l border-border pl-6">
            <span className="block text-[11px] text-muted-foreground">Active</span>
            <span className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {inProgressCount}
            </span>
          </div>
        </div>
      </header>

      {/* ── Filters: underline status tabs + search ─────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border">
        <div className="flex items-center gap-6 overflow-x-auto" role="tablist" aria-label="Category status">
          {(
            [
              { id: 'all', label: `All (${categories.length})` },
              { id: 'in-progress', label: `In progress (${inProgressCount})` },
              { id: 'mastered', label: `Mastered (${masteredCount})` },
              { id: 'unstarted', label: `Unstarted (${unstartedCount})` },
            ] as const
          ).map((tab) => {
            const active = selectedTag === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedTag(tab.id)}
                className={cn(
                  'relative pb-3 text-xs font-mono whitespace-nowrap transition-colors cursor-pointer',
                  active ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="nonstd-status-rule"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-emerald-500"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="w-full md:w-72 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Search categories or tricks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-8 text-xs bg-surface-sunken/40 border border-border rounded-md focus:outline-none focus:border-emerald-500/60 placeholder:text-muted-foreground/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Full-width category grid ────────────────────────────────── */}
      {filteredCategories.length === 0 ? (
        <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No matching categories</p>
            <p className="text-xs text-muted-foreground">
              {searchQuery
                ? `No categories match "${searchQuery}".`
                : 'No categories match the active status filter.'}
            </p>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTag('all');
              }}
              className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filteredCategories.map((cat, idx) => {
            const stat = statsMap[cat.category] ?? { total: cat.problemCount, completed: 0 };
            const pct = stat.total > 0 ? Math.round((stat.completed / stat.total) * 100) : 0;
            const complete = stat.total > 0 && stat.completed >= stat.total;
            const inProgress = stat.completed > 0 && !complete;

            return (
              <Link
                key={cat.slug}
                href={`/non-standard/${cat.slug}`}
                className={cn(
                  'group relative flex flex-col justify-between p-5 rounded-xl border bg-card hover:border-emerald-500/55 transition-colors overflow-hidden',
                  complete ? 'border-emerald-500/35' : 'border-border'
                )}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground/70 tabular-nums">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span className="text-border">·</span>
                      <span
                        className={cn(
                          complete
                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            : inProgress
                              ? 'text-emerald-600/90 dark:text-emerald-400/90 font-medium'
                              : 'text-muted-foreground'
                        )}
                      >
                        {complete ? 'Mastered' : inProgress ? 'In progress' : 'Not started'}
                      </span>
                    </span>
                    <ProgressRing pct={pct} size={34} stroke={2.5} completed={complete} />
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                      {cat.shortName}
                    </h2>
                    {cat.note && (
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {cat.note}
                      </p>
                    )}
                  </div>

                  <p className="text-xs font-mono text-muted-foreground tabular-nums">
                    <span className={cn(stat.completed > 0 && 'text-emerald-600 dark:text-emerald-400 font-semibold')}>
                      {stat.completed}
                    </span>
                    /{stat.total} solved
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  <span>{complete ? 'Review' : inProgress ? 'Continue' : 'Practice'}</span>
                  <ArrowUpRight className="size-3.5 text-emerald-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>

                <div className="absolute inset-x-0 bottom-0 h-[3px] bg-emerald-500/10">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full bg-emerald-500 transition-all duration-500"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
