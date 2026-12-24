'use client';

import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ActivityItem, ProfileStats } from '../_types';

interface ProfileOverviewTabProps {
  stats: ProfileStats;
  recentActivity: ActivityItem[];
}

function pctOf(completed: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.round((completed / total) * 100);
}

export function ProfileOverviewTab({ stats, recentActivity }: ProfileOverviewTabProps) {
  const easyStats = stats.difficultyMix.Easy || { total: 0, completed: 0 };
  const mediumStats = stats.difficultyMix.Medium || { total: 0, completed: 0 };
  const hardStats = stats.difficultyMix.Hard || { total: 0, completed: 0 };

  const patternPct = pctOf(stats.completedPatternProblems, stats.totalPatternProblems);
  const nonStandardPct = pctOf(stats.nonStandard.completed, stats.nonStandard.total);
  const cpPct = pctOf(stats.cp.completed, stats.cp.total);

  const masteredPatterns = stats.patternBreakdown.filter(
    (p) => p.total > 0 && p.completed === p.total
  ).length;

  const kpis = [
    {
      label: 'Total Solved',
      value: `${stats.grandTotalCompleted}`,
      sub: `of ${stats.grandTotalProblems}`,
      pct: stats.grandPct,
    },
    {
      label: 'Patterns',
      value: `${stats.completedPatternProblems}`,
      sub: `of ${stats.totalPatternProblems}`,
      pct: patternPct,
    },
    {
      label: 'Non-Standard OA',
      value: `${stats.nonStandard.completed}`,
      sub: `of ${stats.nonStandard.total}`,
      pct: nonStandardPct,
    },
    {
      label: 'Competitive Arena',
      value: `${stats.cp.completed}`,
      sub: `of ${stats.cp.total}`,
      pct: cpPct,
    },
  ];

  const difficultyRows = [
    {
      label: 'Easy',
      completed: easyStats.completed,
      total: easyStats.total,
      pct: pctOf(easyStats.completed, easyStats.total),
      dot: 'bg-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
      bar: 'bg-emerald-500',
    },
    {
      label: 'Medium',
      completed: mediumStats.completed,
      total: mediumStats.total,
      pct: pctOf(mediumStats.completed, mediumStats.total),
      dot: 'bg-amber-500',
      text: 'text-amber-600 dark:text-amber-400',
      bar: 'bg-amber-500',
    },
    {
      label: 'Hard',
      completed: hardStats.completed,
      total: hardStats.total,
      pct: pctOf(hardStats.completed, hardStats.total),
      dot: 'bg-rose-500',
      text: 'text-rose-500',
      bar: 'bg-rose-500',
    },
  ];

  const tracks = [
    {
      href: '/dsa',
      kicker: 'Core Track',
      title: 'DSA Patterns Catalog',
      meta: `${stats.completedPatternProblems}/${stats.totalPatternProblems} · ${patternPct}%`,
      pct: patternPct,
    },
    {
      href: '/non-standard',
      kicker: 'Advanced Archetype',
      title: 'Non-Standard OA Track',
      meta: `${stats.nonStandard.completed}/${stats.nonStandard.total} · ${nonStandardPct}%`,
      pct: nonStandardPct,
    },
    {
      href: '/cp',
      kicker: 'Competition',
      title: 'Competitive Arena',
      meta: `${stats.cp.completed}/${stats.cp.total} · ${cpPct}%`,
      pct: cpPct,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hairline 4-Column KPI Ledger */}
      <section className="grid grid-cols-2 xl:grid-cols-4 border border-border rounded-lg bg-card overflow-hidden">
        {kpis.map((kpi, idx) => (
          <div
            key={kpi.label}
            className={cn(
              'p-4 sm:p-5 flex flex-col justify-between gap-3',
              idx % 2 === 1 && 'border-l border-border',
              idx >= 2 && 'border-t xl:border-t-0 border-border',
              idx === 2 && 'xl:border-l'
            )}
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
              {kpi.label}
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-mono tabular-nums">
                <span className="text-2xl font-bold text-foreground">{kpi.value}</span>
                <span className="text-xs text-muted-foreground ml-1.5">{kpi.sub}</span>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {kpi.pct}%
              </span>
            </div>
            <div className="h-[3px] w-full bg-surface-sunken rounded-full overflow-hidden">
              <div
                style={{ width: `${kpi.pct}%` }}
                className="h-full bg-emerald-500 rounded-full transition-[width] duration-700 ease-out"
              />
            </div>
          </div>
        ))}
      </section>

      {/* Pattern Coverage Matrix */}
      {stats.patternBreakdown.length > 0 && (
        <section className="border border-border rounded-lg bg-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-border">
            <div>
              <h3 className="font-display text-base font-bold tracking-tight text-foreground">
                Pattern Coverage
              </h3>
              <p className="text-xs text-muted-foreground">
                Direct completion across every DSA pattern roadmap.
              </p>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
              {masteredPatterns}/{stats.patternBreakdown.length} mastered
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-x-6 gap-y-3.5">
            {stats.patternBreakdown.map((pat) => (
              <Link
                key={pat.slug}
                href={`/dsa/${pat.slug}`}
                className="group space-y-1.5 py-1 transition-colors"
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate transition-colors">
                    {pat.title}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
                    {pat.completed}/{pat.total}
                  </span>
                </div>
                <div className="h-[3px] w-full rounded-full bg-surface-sunken overflow-hidden">
                  <div
                    style={{ width: `${pat.pct}%` }}
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                  />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Difficulty Spectrum */}
      <section className="border border-border rounded-lg bg-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight text-foreground">
              Difficulty Spectrum
            </h3>
            <p className="text-xs text-muted-foreground">
              Share of solved problems across Easy, Medium, and Hard tiers.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-foreground font-semibold">
            {stats.grandTotalCompleted} solved
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-surface-sunken overflow-hidden flex">
          {difficultyRows.map((row) => (
            <div
              key={row.label}
              style={{
                width:
                  stats.grandTotalCompleted > 0
                    ? `${(row.completed / stats.grandTotalCompleted) * 100}%`
                    : '0%',
              }}
              className={`h-full ${row.bar} transition-[width] duration-700`}
              title={`${row.label}: ${row.completed}`}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-border pt-4 gap-5 sm:gap-0 sm:divide-x sm:divide-border">
          {difficultyRows.map((row, idx) => (
            <div
              key={row.label}
              className={idx === 0 ? 'sm:pr-6' : idx === 1 ? 'sm:px-6' : 'sm:pl-6'}
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className={`flex items-center gap-1.5 font-semibold ${row.text}`}>
                  <span className={`size-1.5 rounded-full ${row.dot}`} />
                  {row.label}
                </span>
                <span className="tabular-nums text-muted-foreground">{row.pct}%</span>
              </div>
              <div className="mt-1.5 font-mono tabular-nums flex items-baseline gap-1.5">
                <span className="text-xl font-bold text-foreground">{row.completed}</span>
                <span className="text-xs text-muted-foreground">/ {row.total}</span>
              </div>
              <div className="mt-2 h-[3px] w-full rounded-full bg-surface-sunken overflow-hidden">
                <div
                  style={{ width: `${row.pct}%` }}
                  className={`h-full rounded-full ${row.bar}`}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Split Lower Ledger: Recent Activity & Track Shortcuts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 border border-border rounded-lg bg-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-foreground">
              Recent Activity
            </h3>
            <span className="text-[11px] font-mono text-muted-foreground">Last 5 events</span>
          </div>

          {recentActivity.length > 0 ? (
            <ul className="divide-y divide-border">
              {recentActivity.slice(0, 5).map((act) => (
                <li
                  key={act._id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-surface-sunken/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-xs font-medium text-foreground truncate">
                      {act.entity?.title || act.kind.replace('.', ' ')}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                    {format(new Date(act.createdAt), 'MMM d, h:mm a')}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-xs font-mono text-muted-foreground text-center">
              No activity logged yet. Solve your first problem to start the feed.
            </p>
          )}
        </section>

        <section className="xl:col-span-5 border border-border rounded-lg bg-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-foreground">Tracks</h3>
            <span className="text-[11px] font-mono text-muted-foreground">Jump in</span>
          </div>

          <ul className="divide-y divide-border">
            {tracks.map((track) => (
              <li key={track.href}>
                <Link
                  href={track.href}
                  className="px-5 py-4 block group hover:bg-surface-sunken/30 transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                        {track.kicker}
                      </span>
                      <span className="text-sm font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors block">
                        {track.title}
                      </span>
                    </div>
                    <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-emerald-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 shrink-0 mt-0.5" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-[3px] flex-1 bg-surface-sunken rounded-full overflow-hidden">
                      <div
                        style={{ width: `${track.pct}%` }}
                        className="h-full bg-emerald-500 rounded-full"
                      />
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-muted-foreground shrink-0">
                      {track.meta}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
