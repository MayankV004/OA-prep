'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowUpRight, Search, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { groupQueries, questionQueries } from '@/lib/queries/content';
import { Skeleton } from '@/components/ui/skeleton';
import { SubjectFlashcardStats } from '@/types/interview';

interface Group {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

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

export default function InterviewPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'due' | 'mastered'>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  const { data: groups = [], isLoading: isGroupsLoading } = useQuery(
    groupQueries.byKind<Group[]>('interview')
  );
  const { data: statsData, isLoading: isStatsLoading } = useQuery(questionQueries.stats());

  const subjectStatsMap = useMemo(() => {
    const map = new Map<string, SubjectFlashcardStats>();
    statsData?.subjects?.forEach((s) => {
      map.set(s.subjectId, s);
      map.set(s.slug, s);
    });
    return map;
  }, [statsData]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return groups.filter((g) => {
      if (q) {
        const matches =
          g.name.toLowerCase().includes(q) ||
          g.slug.toLowerCase().includes(q) ||
          (g.description || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      const stats = subjectStatsMap.get(g._id) || subjectStatsMap.get(g.slug);
      if (filterMode === 'due') return (stats?.dueCount || 0) > 0;
      if (filterMode === 'mastered')
        return (stats?.masteryPercentage || 0) === 100 && (stats?.totalQuestions || 0) > 0;
      return true;
    });
  }, [groups, searchQuery, filterMode, subjectStatsMap]);

  const overall = statsData?.overall;
  const isLoading = isGroupsLoading || isStatsLoading;

  return (
    <div className="w-full pb-20 space-y-8">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>Spaced-repetition Q&amp;A</span>
            </span>
            {overall && overall.totalQuestions > 0 && (
              <>
                <span className="text-border">·</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {overall.totalMastered} / {overall.totalQuestions} mastered ({overall.masteryPercentage}%)
                </span>
              </>
            )}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Interview Q&amp;A.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
            High-yield technical questions and 3D spaced-repetition flashcards across core CS subjects.
          </p>
          {overall && overall.totalQuestions > 0 && (
            <div className="pt-1 max-w-md">
              <div className="h-[3px] w-full rounded-full bg-emerald-500/15 overflow-hidden">
                <div
                  style={{ width: `${overall.masteryPercentage}%` }}
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right: 4-metric hairline telemetry strip */}
        {overall && overall.totalQuestions > 0 && (
          <div className="lg:col-span-5 lg:border-l lg:border-border/70 lg:pl-8 grid grid-cols-4 gap-4 font-mono">
            <div>
              <span className="block text-[10px] text-muted-foreground">Total</span>
              <span className="font-display text-2xl font-bold text-foreground tabular-nums">
                {overall.totalQuestions}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground">Mastered</span>
              <span className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {overall.totalMastered}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground">Due</span>
              <span className="font-display text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {overall.totalDue}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground">Starred</span>
              <span className="font-display text-2xl font-bold text-foreground tabular-nums">
                {overall.totalBookmarked}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* ── Filters: underline tabs + search ────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border">
        <div className="flex items-center gap-6 overflow-x-auto" role="tablist" aria-label="Module filter">
          {(
            [
              { id: 'all', label: `All (${groups.length})` },
              { id: 'due', label: 'Due for review' },
              { id: 'mastered', label: 'Mastered' },
            ] as const
          ).map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterMode(tab.id)}
                className={cn(
                  'relative pb-3 text-xs font-mono whitespace-nowrap transition-colors cursor-pointer',
                  active ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="interview-filter-rule"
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subjects..."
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

      {/* ── Subject cards grid ──────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-5 rounded-xl border border-border bg-card space-y-4">
              <div className="flex justify-between items-center">
                <Skeleton className="h-3.5 w-24 rounded" />
                <Skeleton className="size-8 rounded-full" />
              </div>
              <Skeleton className="h-6 w-3/4 rounded" />
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-8 w-full rounded mt-4" />
            </div>
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No question sets found</p>
            <p className="text-xs text-muted-foreground">
              {searchQuery || filterMode !== 'all'
                ? 'Try clearing your search or status filter.'
                : 'Interview subjects will appear here once added.'}
            </p>
          </div>
          {(searchQuery || filterMode !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterMode('all');
              }}
              className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filteredGroups.map((group, idx) => {
            const stats = subjectStatsMap.get(group._id) || subjectStatsMap.get(group.slug);
            const total = stats?.totalQuestions || 0;
            const mastered = stats?.masteredCount || 0;
            const pct = stats?.masteryPercentage || 0;
            const due = stats?.dueCount || 0;
            const isMastered = pct === 100 && total > 0;

            return (
              <article
                key={group._id}
                className={cn(
                  'group relative flex flex-col justify-between p-5 rounded-xl border bg-card transition-colors overflow-hidden',
                  isMastered
                    ? 'border-emerald-500/35'
                    : 'border-border hover:border-emerald-500/45'
                )}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground/70 tabular-nums">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span className="text-border">·</span>
                      {due > 0 ? (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          {due} due
                        </span>
                      ) : isMastered ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          Mastered
                        </span>
                      ) : (
                        <span>{total} questions</span>
                      )}
                    </span>
                    {total > 0 && (
                      <ProgressRing pct={pct} size={34} stroke={2.5} completed={isMastered} />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="font-display text-xl font-bold tracking-tight text-foreground leading-snug">
                      {group.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                      {group.description ||
                        'Core concepts, edge cases, and real interview questions with concise model answers.'}
                    </p>
                  </div>

                  {total > 0 && (
                    <p className="text-xs font-mono text-muted-foreground tabular-nums">
                      <span className={cn(mastered > 0 && 'text-emerald-600 dark:text-emerald-400 font-semibold')}>
                        {mastered}
                      </span>
                      /{total} mastered
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                  <Link
                    href={`/interview/${group.slug}?mode=list`}
                    className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <span>Browse</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>

                  <Link
                    href={`/interview/${group.slug}?mode=deck`}
                    className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors"
                  >
                    <span>Flashcards</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>

                <div className="absolute inset-x-0 bottom-0 h-[3px] bg-emerald-500/10">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full bg-emerald-500 transition-all duration-500"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
