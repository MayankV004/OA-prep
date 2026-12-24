'use client';

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { motion } from 'motion/react';

import { problemsApi } from '@/lib/api/problems';
import { cn } from '@/lib/utils';

interface PatternStat {
  group: string;
  slug?: string;
  total: number;
  completed: number;
}

interface LastPracticedInfo {
  title: string;
  slug: string;
  completed?: number;
  total?: number;
  updatedAt?: string;
}

interface CategoryFilterItem {
  id: string;
  label: string;
  keywords: string[];
}

const CATEGORY_FILTERS: CategoryFilterItem[] = [
  { id: 'all', label: 'All', keywords: [] },
  { id: 'two-pointers', label: 'Pointers & Window', keywords: ['pointer', 'window', 'two pointers', 'sliding'] },
  { id: 'fast-slow', label: 'Fast/Slow & Cyclic', keywords: ['cyclic', 'fast', 'slow', 'linked list'] },
  { id: 'trees-graphs', label: 'Trees & Graphs', keywords: ['tree', 'graph', 'bfs', 'dfs', 'topological'] },
  { id: 'intervals-heaps', label: 'Intervals & Heaps', keywords: ['interval', 'heap', 'merge', 'k-way'] },
  { id: 'dp', label: 'DP', keywords: ['dynamic', 'dp', 'knapsack', 'subsets'] },
  { id: 'binary-search', label: 'Binary Search', keywords: ['binary search', 'search', 'modified'] },
];

function ProgressRing({
  pct,
  size = 36,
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
      aria-label={`${pct}% complete`}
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

const subscribeLastPattern = (callback: () => void) => {
  const onStorage = (e: StorageEvent) => {
    if (e.key === 'bigo_last_pattern') callback();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
};

const getLastPatternSnapshot = () => {
  try {
    return window.localStorage.getItem('bigo_last_pattern');
  } catch {
    return null;
  }
};

const getLastPatternServerSnapshot = () => null;

interface PatternCardItem {
  _id?: string;
  slug: string;
  title: string;
  description?: string;
  concept?: string;
  useCases?: string[];
  timeComplexity?: string;
  spaceComplexity?: string;
  variations?: Array<{ _id?: string; id?: string; problems?: unknown[] }>;
}

type ProgressApiResponse =
  | PatternStat[]
  | { stats?: PatternStat[]; lastPracticed?: LastPracticedInfo | null };

export default function DSAPageClient({ initialPatterns }: { initialPatterns: PatternCardItem[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in-progress' | 'mastered' | 'unstarted'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const rawLocalLastPattern = useSyncExternalStore(
    subscribeLastPattern,
    getLastPatternSnapshot,
    getLastPatternServerSnapshot
  );

  const localLastPattern = useMemo<LastPracticedInfo | null>(() => {
    if (!rawLocalLastPattern) return null;
    try {
      return JSON.parse(rawLocalLastPattern) as LastPracticedInfo;
    } catch {
      return null;
    }
  }, [rawLocalLastPattern]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { data: progressResponse } = useQuery<ProgressApiResponse>({
    queryKey: ['problems', 'progress', 'pattern'],
    queryFn: () => problemsApi.getProgressRaw<ProgressApiResponse>('pattern'),
    staleTime: 15_000,
  });

  const progressList = useMemo<PatternStat[]>(
    () => (Array.isArray(progressResponse) ? progressResponse : progressResponse?.stats || []),
    [progressResponse]
  );

  const statsMap = useMemo(
    () => Object.fromEntries(progressList.map((p) => [p.group, p])),
    [progressList]
  );

  const apiLastPracticed: LastPracticedInfo | null =
    !Array.isArray(progressResponse) ? progressResponse?.lastPracticed || null : null;

  // Hydrate completed/total from statsMap when localStorage only holds slug & title
  const lastPracticed = useMemo(() => {
    const raw = apiLastPracticed || localLastPattern;
    if (!raw) return null;
    const stat = statsMap[raw.title];
    const completed = typeof raw.completed === 'number' ? raw.completed : stat?.completed ?? 0;
    const total = typeof raw.total === 'number' ? raw.total : stat?.total ?? 0;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { ...raw, completed, total, pct };
  }, [apiLastPracticed, localLastPattern, statsMap]);

  const { totalSolved, totalProblems, masteredCount, inProgressCount } = useMemo(() => {
    let solved = 0;
    let total = 0;
    let mastered = 0;
    let inProg = 0;
    for (const p of initialPatterns) {
      const s = statsMap[p.title];
      if (!s) continue;
      solved += s.completed;
      total += s.total;
      if (s.total > 0 && s.completed >= s.total) mastered++;
      else if (s.completed > 0) inProg++;
    }
    return { totalSolved: solved, totalProblems: total, masteredCount: mastered, inProgressCount: inProg };
  }, [initialPatterns, statsMap]);

  const unstartedCount = Math.max(0, initialPatterns.length - masteredCount - inProgressCount);

  const filteredPatterns = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return initialPatterns.filter((pattern) => {
      const matchesSearch =
        !q ||
        pattern.title.toLowerCase().includes(q) ||
        (pattern.useCases || []).some((tag) => tag.toLowerCase().includes(q)) ||
        (pattern.timeComplexity || '').toLowerCase().includes(q) ||
        (pattern.spaceComplexity || '').toLowerCase().includes(q);
      if (!matchesSearch) return false;

      const stat = statsMap[pattern.title] ?? { total: 0, completed: 0 };
      const isMastered = stat.total > 0 && stat.completed >= stat.total;
      const isInProgress = stat.completed > 0 && stat.completed < stat.total;
      const isUnstarted = !stat.completed || stat.completed === 0;

      if (statusFilter === 'mastered' && !isMastered) return false;
      if (statusFilter === 'in-progress' && !isInProgress) return false;
      if (statusFilter === 'unstarted' && !isUnstarted) return false;

      if (categoryFilter !== 'all') {
        const cat = CATEGORY_FILTERS.find((c) => c.id === categoryFilter);
        if (cat) {
          const hay = `${pattern.title} ${(pattern.useCases || []).join(' ')}`.toLowerCase();
          if (!cat.keywords.some((kw) => hay.includes(kw))) return false;
        }
      }

      return true;
    });
  }, [initialPatterns, searchQuery, statusFilter, categoryFilter, statsMap]);

  const hasActiveFilters = searchQuery !== '' || statusFilter !== 'all' || categoryFilter !== 'all';
  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  const overallPct =
    totalProblems > 0 ? Math.round((totalSolved / totalProblems) * 100) : 0;

  return (
    <div className="w-full pb-20 space-y-8">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>{initialPatterns.length} core patterns</span>
            </span>
            <span className="text-border">·</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {totalSolved} / {totalProblems} solved ({overallPct}%)
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Algorithmic patterns.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
            Reusable blueprints, complexity trade-offs, and high-yield problem variations for coding interviews.
          </p>
          <div className="pt-1 max-w-md">
            <div className="h-[3px] w-full rounded-full bg-emerald-500/15 overflow-hidden">
              <div
                style={{ width: `${overallPct}%` }}
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              />
            </div>
          </div>
        </div>

        {/* Resume active pattern */}
        {lastPracticed && (
          <div className="lg:col-span-4 lg:border-l lg:border-border/70 lg:pl-8 space-y-2.5">
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Resume last track
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground truncate">
                {lastPracticed.title}
              </p>
              {lastPracticed.total > 0 && (
                <p className="text-xs font-mono text-muted-foreground tabular-nums">
                  {lastPracticed.completed} / {lastPracticed.total} solved · {lastPracticed.pct}%
                </p>
              )}
            </div>
            <Link
              href={`/dsa/${lastPracticed.slug}`}
              className="group inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit"
            >
              <span>Continue</span>
              <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        )}
      </header>

      {/* ── Filters: underline status tabs + search + categories ────── */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border">
          <div className="flex items-center gap-6 overflow-x-auto" role="tablist" aria-label="Pattern status">
            {(
              [
                { id: 'all', label: `All (${initialPatterns.length})` },
                { id: 'in-progress', label: `In progress (${inProgressCount})` },
                { id: 'mastered', label: `Mastered (${masteredCount})` },
                { id: 'unstarted', label: `Unstarted (${unstartedCount})` },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    'relative pb-3 text-xs font-mono whitespace-nowrap transition-colors cursor-pointer',
                    active ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="dsa-status-rule"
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
                ref={searchInputRef}
                type="text"
                placeholder="Search patterns or O(N)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 pl-8 pr-8 text-xs bg-surface-sunken/40 border border-border rounded-md focus:outline-none focus:border-emerald-500/60 placeholder:text-muted-foreground/70"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                >
                  <X className="size-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-muted-foreground/70 pointer-events-none">
                  /
                </kbd>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-mono whitespace-nowrap border transition-colors cursor-pointer',
                    active
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground shrink-0">
            <span className="tabular-nums">
              {filteredPatterns.length} / {initialPatterns.length}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Architectural pattern grid ──────────────────────────────── */}
      {filteredPatterns.length === 0 ? (
        <div className="py-16 border-y border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No matching patterns</p>
            <p className="text-xs text-muted-foreground">
              {searchQuery
                ? `No patterns match "${searchQuery}".`
                : 'No patterns fit the selected status and category filters.'}
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filteredPatterns.map((pattern, idx) => {
            const stat = statsMap[pattern.title] ?? { total: 0, completed: 0 };
            const pct = stat.total > 0 ? Math.round((stat.completed / stat.total) * 100) : 0;
            const isMastered = stat.total > 0 && stat.completed >= stat.total;
            const isInProgress = stat.completed > 0 && stat.completed < stat.total;
            const variationsCount = pattern.variations?.length || 0;

            return (
              <Link
                key={pattern.slug || pattern.title}
                href={`/dsa/${pattern.slug}`}
                className={cn(
                  'group relative flex flex-col justify-between p-5 rounded-xl border bg-card hover:border-emerald-500/55 transition-colors overflow-hidden',
                  isMastered ? 'border-emerald-500/35' : 'border-border'
                )}
              >
                <div className="space-y-4">
                  {/* Top meta line + flat emerald progress ring */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground/70 tabular-nums">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span className="text-border">·</span>
                      <span
                        className={cn(
                          isMastered
                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            : isInProgress
                              ? 'text-emerald-600/90 dark:text-emerald-400/90 font-medium'
                              : 'text-muted-foreground'
                        )}
                      >
                        {isMastered ? 'Mastered' : isInProgress ? 'In progress' : 'Not started'}
                      </span>
                    </span>
                    <ProgressRing pct={pct} size={34} stroke={2.5} completed={isMastered} />
                  </div>

                  {/* Title */}
                  <h2 className="font-display text-lg font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                    {pattern.title}
                  </h2>

                  {/* Compact mono metadata */}
                  <div className="space-y-1 text-xs font-mono text-muted-foreground tabular-nums">
                    <p>
                      {variationsCount} variation{variationsCount !== 1 ? 's' : ''} ·{' '}
                      <span className={cn(stat.completed > 0 && 'text-emerald-600 dark:text-emerald-400 font-semibold')}>
                        {stat.completed}
                      </span>
                      /{stat.total} solved
                    </p>
                    {(pattern.timeComplexity || pattern.spaceComplexity) && (
                      <p className="truncate text-[11px] text-muted-foreground/80">
                        {[pattern.timeComplexity, pattern.spaceComplexity].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer action */}
                <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  <span>{isMastered ? 'Review' : isInProgress ? 'Continue' : 'Open pattern'}</span>
                  <ArrowUpRight className="size-3.5 text-emerald-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>

                {/* Bottom 3px hairline emerald progress bar */}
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
