'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useMemo, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import { subscriptionApi } from '@/lib/api/subscription';
import { focusApi } from '@/lib/api/focus';
import { queryKeys } from '@/lib/query-keys';
import { logger } from '@/lib/telemetry/logger';
import { authClient } from '@/lib/auth-client';
import { dashboardQueries } from '@/lib/queries/dashboard';
import { problemQueries } from '@/lib/queries/problems';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ProgressGroupStat } from '@/types/problem';

const CompletionTrend = dynamic(
  () => import('@/components/dashboard/CompletionTrend').then((m) => m.CompletionTrend),
  {
    loading: () => <Skeleton className="h-[220px] w-full rounded-xl" />,
    ssr: false,
  }
);

const GroupProgress = dynamic(
  () => import('@/components/dashboard/GroupProgress').then((m) => m.GroupProgress),
  {
    loading: () => <Skeleton className="h-[280px] w-full rounded-xl" />,
    ssr: false,
  }
);

export default function DashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const verifiedRef = useRef(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'patterns'>('overview');
  const [sprintOverride, setSprintOverride] = useState<14 | 30 | 60 | null>(null);
  const storedSprint = useSyncExternalStore<14 | 30 | 60>(
    (onStoreChange) => {
      window.addEventListener('storage', onStoreChange);
      return () => window.removeEventListener('storage', onStoreChange);
    },
    () => {
      const saved = Number(window.localStorage.getItem('bigo:sprintDays'));
      return saved === 14 || saved === 30 || saved === 60 ? saved : 30;
    },
    () => 30
  );
  const sprintDays = sprintOverride ?? storedSprint;

  const handleSprintChange = (days: 14 | 30 | 60) => {
    setSprintOverride(days);
    try {
      window.localStorage.setItem('bigo:sprintDays', String(days));
    } catch {}
  };

  const orderId = searchParams.get('order_id');
  const subscriptionId = searchParams.get('subscription_id');
  const paymentStatus = searchParams.get('payment');

  const { data: session } = authClient.useSession();
  const userName = session?.user?.name?.split(' ')[0] || 'Candidate';

  // Fast server-side verification after Cashfree redirects back. Webhooks remain authoritative.
  useEffect(() => {
    if (paymentStatus === 'success' && (orderId || subscriptionId) && !verifiedRef.current) {
      verifiedRef.current = true;
      subscriptionApi
        .verifySession({ orderId: orderId || undefined, subscriptionId: subscriptionId || undefined })
        .then((res) => {
          if (res.success) {
            toast.success('Subscription activated', {
              description: 'BigO Pro is now active.',
            });
            queryClient.invalidateQueries({ queryKey: ['subscription'] });
          }
        })
        .catch((err) => {
          logger.error('Session verification error', {
            error: err instanceof Error ? err.message : String(err),
          });
        })
        .finally(() => {
          router.replace('/dashboard');
        });
    }
  }, [orderId, subscriptionId, paymentStatus, queryClient, router]);

  const { data: stats, isLoading } = useQuery(dashboardQueries.stats('me'));
  const { data: rawPatternProgress } = useQuery(problemQueries.progressStats('pattern'));
  const { data: focusSummary } = useQuery({
    queryKey: queryKeys.focus.summary(),
    queryFn: () => focusApi.getSummary(),
    staleTime: 60 * 1000,
    retry: false,
  });

  const patternProgress = useMemo<ProgressGroupStat[]>(() => {
    if (Array.isArray(rawPatternProgress)) return rawPatternProgress;
    if (
      rawPatternProgress &&
      Array.isArray((rawPatternProgress as { stats?: ProgressGroupStat[] }).stats)
    ) {
      return (rawPatternProgress as { stats?: ProgressGroupStat[] }).stats ?? [];
    }
    return [];
  }, [rawPatternProgress]);

  const totalCompleted = stats?.totalsByKind?.reduce((s, t) => s + t.completed, 0) ?? 0;
  const totalProblems = stats?.totalsByKind?.reduce((s, t) => s + t.total, 0) ?? 0;
  const overallPct = totalProblems > 0 ? Math.round((totalCompleted / totalProblems) * 100) : 0;

  const masteredCount = useMemo(
    () => patternProgress.filter((p) => p.total > 0 && p.completed >= p.total).length,
    [patternProgress]
  );

  // Sort weakest incomplete patterns first so row 01 always answers "what's next?"
  const focusQueue = useMemo(() => {
    return [...patternProgress]
      .filter((p) => p.total > 0 && p.completed < p.total)
      .sort((a, b) => a.completed / a.total - b.completed / b.total)
      .slice(0, 6);
  }, [patternProgress]);

  const nextFocus = focusQueue[0] ?? null;

  const easySolved = stats?.difficultyMix?.Easy ?? 0;
  const medSolved = stats?.difficultyMix?.Medium ?? 0;
  const hardSolved = stats?.difficultyMix?.Hard ?? 0;
  const diffTotal = easySolved + medSolved + hardSolved;
  const tier1Ratio = diffTotal > 0 ? Math.round(((medSolved + hardSolved) / diffTotal) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto pb-16">
      {/* ── Top Readiness Band (echoes hero hairline ruler) ─────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8 space-y-4">
          <div className="text-xs font-mono text-muted-foreground">
            {userName} · placement readiness
          </div>

          {isLoading ? (
            <Skeleton className="h-14 w-56 rounded-xl" />
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-[-0.04em] leading-none text-foreground tabular-nums">
                {overallPct}%
              </h1>
              <span className="text-sm sm:text-base font-mono text-muted-foreground tabular-nums">
                {totalCompleted} / {totalProblems} solved
              </span>
            </div>
          )}

          {/* Hairline progress ruler */}
          <div className="space-y-2.5 max-w-xl">
            <div className="relative h-[2px] w-full bg-border overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overallPct}%` }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-muted-foreground tabular-nums">
              <span>{masteredCount}/{patternProgress.length || 19} patterns mastered</span>
              <span className="text-border">·</span>
              <span>{tier1Ratio}% Med+Hard</span>
            </div>
          </div>
        </div>

        {/* Right: next focus action */}
        <div className="lg:col-span-4 lg:border-l lg:border-border/70 lg:pl-8 space-y-3">
          {nextFocus ? (
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                Next focus
              </span>
              <p className="text-base font-bold text-foreground truncate">
                {nextFocus.group}
              </p>
              <p className="text-xs font-mono text-muted-foreground tabular-nums">
                {nextFocus.completed} / {nextFocus.total} completed
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Jump into a pattern roadmap or timed mock OA.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dsa"
              className="group inline-flex items-center gap-1.5 whitespace-nowrap h-10 px-5 rounded-full text-xs sm:text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-black transition-colors active:scale-[0.98]"
            >
              <span>Practice DSA</span>
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/review"
              className="group inline-flex items-center gap-1 whitespace-nowrap h-10 px-4 rounded-full text-xs sm:text-sm font-semibold text-foreground border border-border hover:border-emerald-500/40 transition-colors"
            >
              <span>Daily review</span>
              <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Study Sprint Pacing Strip ───────────────────────────────── */}
      <section className="py-4 border-b border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Sprint pace
          </span>
          <div className="inline-flex items-center rounded-md border border-border p-0.5 font-mono text-[11px]">
            {([14, 30, 60] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => handleSprintChange(days)}
                className={cn(
                  'px-2.5 py-1 rounded transition-colors cursor-pointer',
                  sprintDays === days
                    ? 'bg-emerald-500 text-black font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>
        <div className="text-xs font-mono text-muted-foreground tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            {(() => {
              const remaining = Math.max(0, totalProblems - totalCompleted);
              const perDay = remaining > 0 ? Math.max(1, Math.ceil(remaining / sprintDays)) : 0;
              return remaining > 0 ? (
                <>
                  <span className="text-foreground font-semibold">{perDay} / day</span> to finish {remaining} remaining in {sprintDays} days
                </>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  All tracked problems completed
                </span>
              );
            })()}
          </span>
          {focusSummary && (
            <>
              <span className="text-border">·</span>
              <Link href="/focus" className="hover:text-foreground transition-colors">
                Focus today:{' '}
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {focusSummary.todayMinutes}m
                </span>{' '}
                / {focusSummary.dailyGoalMinutes}m
                {focusSummary.streak > 0 ? ` (${focusSummary.streak}d streak)` : ''}
              </Link>
            </>
          )}
        </div>
      </section>

      {/* ── Hairline Tab Switcher ────────────────────────────────────── */}
      <div className="flex items-center gap-6 border-b border-border/70">
        {[
          { id: 'overview' as const, label: 'Overview' },
          { id: 'patterns' as const, label: `All patterns (${patternProgress.length || 19})` },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'relative py-3.5 text-sm font-medium transition-colors cursor-pointer outline-none',
                isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span>{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId="dashboard-active-rule"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-emerald-500"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* ── Views ────────────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' ? (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
          >
            {/* LEFT LEDGER (8 cols): Focus Queue → Velocity */}
            <div className="lg:col-span-8 space-y-12 min-w-0">
              {/* Focus queue: weakest incomplete patterns first */}
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-4 pb-2">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Focus queue</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Lowest completion patterns sorted first.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('patterns')}
                    className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer shrink-0"
                  >
                    View all
                  </button>
                </div>

                {focusQueue.length === 0 ? (
                  <div className="py-8 border-t border-border/50 text-sm text-muted-foreground">
                    {isLoading
                      ? 'Loading pattern progress...'
                      : 'All tracked patterns are complete. Jump into a timed mock OA.'}
                  </div>
                ) : (
                  <ol className="border-t border-border/70 divide-y divide-border/50">
                    {focusQueue.map((item, idx) => {
                      const pct = item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0;
                      return (
                        <li key={item.group}>
                          <Link
                            href="/dsa"
                            className="group grid grid-cols-12 items-center gap-4 py-3.5 hover:bg-surface-sunken/50 px-2 -mx-2 rounded-lg transition-colors"
                          >
                            <span className="col-span-1 text-[11px] font-mono text-muted-foreground tabular-nums">
                              0{idx + 1}
                            </span>
                            <span className="col-span-5 sm:col-span-5 text-sm font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                              {item.group}
                            </span>
                            <div className="col-span-3 sm:col-span-3 h-[2px] bg-border overflow-hidden">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-full bg-emerald-500 transition-all duration-300"
                              />
                            </div>
                            <span className="col-span-2 text-right text-xs font-mono text-muted-foreground tabular-nums">
                              {item.completed}/{item.total}
                            </span>
                            <span className="col-span-1 flex justify-end">
                              <ArrowUpRight className="size-3.5 text-muted-foreground/50 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {/* 90-day velocity trend */}
              <section className="space-y-4 pt-8 border-t border-border/70">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-sm font-semibold text-foreground">90-day velocity</h2>
                  <span className="text-xs font-mono text-muted-foreground">daily completions</span>
                </div>
                {isLoading ? (
                  <Skeleton className="h-[220px] w-full rounded-xl" />
                ) : (
                  <CompletionTrend data={stats?.trend ?? []} />
                )}
              </section>
            </div>

            {/* RIGHT TELEMETRY RAIL (4 cols, sticky) */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:border-l lg:border-border/70 lg:pl-10 space-y-10 min-w-0">
              {/* Minimal hairline difficulty breakdown */}
              <section className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Difficulty mix</h2>
                  <span className="text-xs font-mono text-muted-foreground tabular-nums">
                    {diffTotal} total
                  </span>
                </div>

                <div className="space-y-3.5">
                  {[
                    { label: 'Easy', count: easySolved, color: 'bg-emerald-500/60' },
                    { label: 'Medium', count: medSolved, color: 'bg-emerald-500' },
                    { label: 'Hard', count: hardSolved, color: 'bg-foreground' },
                  ].map((row) => {
                    const pct = diffTotal > 0 ? Math.round((row.count / diffTotal) * 100) : 0;
                    return (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-muted-foreground">{row.label}</span>
                          <span className="font-mono text-foreground tabular-nums">
                            {row.count}{' '}
                            <span className="text-muted-foreground">({pct}%)</span>
                          </span>
                        </div>
                        <div className="h-[3px] w-full bg-border overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className={cn('h-full transition-all duration-500', row.color)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Quick tracks (replaces 3 glowing mission cards) */}
              <section className="pt-8 border-t border-border/70 space-y-2">
                <h2 className="text-xs font-mono font-semibold text-muted-foreground pb-1">
                  Quick launch
                </h2>
                <ul className="divide-y divide-border/50">
                  {[
                    {
                      label: 'Diagnostic OA',
                      meta: '90m timed',
                      href: '/oa/free-universal-diagnostic-oa',
                    },
                    {
                      label: 'Pattern roadmaps',
                      meta: `${patternProgress.length || 19} tracks`,
                      href: '/dsa',
                    },
                    {
                      label: 'CS core sheets',
                      meta: 'OS · DBMS · CN',
                      href: '/subjects',
                    },
                  ].map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group flex items-center justify-between py-3 text-sm"
                      >
                        <span className="font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {item.label}
                        </span>
                        <span className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                          <span>{item.meta}</span>
                          <ArrowUpRight className="size-3.5 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Recent activity log */}
              <section className="pt-8 border-t border-border/70 space-y-4">
                <h2 className="text-sm font-semibold text-foreground">Recent activity</h2>
                <div className="max-h-[320px] overflow-y-auto pr-1">
                  {isLoading ? (
                    <Skeleton className="h-[180px] w-full rounded-xl" />
                  ) : (
                    <ActivityFeed events={stats?.recent ?? []} />
                  )}
                </div>
              </section>
            </aside>
          </motion.div>
        ) : (
          <motion.div
            key="patterns"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="pt-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border/70">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  {patternProgress.length || 19} pattern roadmaps
                </h2>
                <p className="text-sm text-muted-foreground">
                  Filter and track completion across every interview category.
                </p>
              </div>
              <Link
                href="/dsa"
                className="group inline-flex items-center gap-1.5 whitespace-nowrap h-9 px-4 rounded-full text-xs font-semibold border border-border hover:border-emerald-500/40 text-foreground transition-colors w-fit"
              >
                <span>Open DSA workspace</span>
                <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
              </Link>
            </div>

            <GroupProgress
              data={patternProgress ?? []}
              showSearch={true}
              maxHeight="max-h-[680px]"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
