'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowUpRight, BellRing } from 'lucide-react';
import { format, parseISO } from 'date-fns';

import { Skeleton } from '@/components/ui/skeleton';
import { CpProfileOverviewCard, UserCpProfileData } from '@/components/cp/CpProfileOverviewCard';
import { ContestHistoryTable, ContestHistoryRecord } from '@/components/cp/ContestHistoryTable';
import { ContestAlertPreferencesModal } from '@/components/contests/ContestAlertPreferencesModal';
import { STALE_TIMES } from '@/lib/query-keys';
import { cpQueries } from '@/lib/queries/cp';

const RatingProgressChart = dynamic(
  () => import('@/components/cp/RatingProgressChart').then((m) => m.RatingProgressChart),
  {
    loading: () => <Skeleton className="h-[340px] w-full rounded-xl" />,
    ssr: false,
  }
);

interface PerformanceData {
  success: boolean;
  profile: UserCpProfileData;
  contests: ContestHistoryRecord[];
  chartData: Array<{
    date: string;
    codeforces?: number;
    leetcode?: number;
    atcoder?: number;
    codechef?: number;
  }>;
  totalContestsAttended: number;
}

const PLATFORM_SHORTCUTS = [
  { name: 'LeetCode', slug: 'leetcode-contest', dot: 'bg-amber-500' },
  { name: 'Codeforces', slug: 'codeforces', dot: 'bg-blue-500' },
  { name: 'CodeChef', slug: 'codechef', dot: 'bg-orange-500' },
  { name: 'AtCoder', slug: 'atcoder', dot: 'bg-cyan-500' },
];

export default function CPPage() {
  const { data: perfData, isLoading } = useQuery({
    ...cpQueries.performance<PerformanceData>(),
    staleTime: STALE_TIMES.userSlow,
    placeholderData: (previousData) => previousData,
  });

  const totalContests = perfData?.totalContestsAttended ?? perfData?.contests?.length ?? 0;
  const compositeScore = perfData?.profile?.compositeScore ?? 0;

  const { maxRating, peakPlatform, peakRankBadge, connectedCount, latestContest } = useMemo(() => {
    const prof = perfData?.profile;
    const contests = perfData?.contests || [];

    let count = 0;
    let peak = 0;
    let peakPlat = 'None yet';
    let rankBadge = '';

    if (prof?.codeforces?.handle) {
      count++;
      const r = prof.codeforces.maxRating || prof.codeforces.rating || 0;
      if (r > peak) {
        peak = r;
        peakPlat = 'Codeforces';
        rankBadge = prof.codeforces.rank ? prof.codeforces.rank : '';
      }
    }
    if (prof?.leetcode?.username) {
      count++;
      const r = prof.leetcode.rating || 0;
      if (r > peak) {
        peak = r;
        peakPlat = 'LeetCode';
        rankBadge = prof.leetcode.topPercentage
          ? `Top ${prof.leetcode.topPercentage}%`
          : prof.leetcode.globalRanking
            ? `Rank #${prof.leetcode.globalRanking.toLocaleString()}`
            : '';
      }
    }
    if (prof?.codechef?.handle) {
      count++;
      const r = prof.codechef.rating || 0;
      if (r > peak) {
        peak = r;
        peakPlat = 'CodeChef';
        rankBadge = prof.codechef.stars ? `${prof.codechef.stars}` : '';
      }
    }
    if (prof?.atcoder?.handle) {
      count++;
      const r = prof.atcoder.highestRating || prof.atcoder.rating || 0;
      if (r > peak) {
        peak = r;
        peakPlat = 'AtCoder';
        rankBadge = prof.atcoder.color ? prof.atcoder.color : '';
      }
    }

    return {
      maxRating: peak,
      peakPlatform: peakPlat,
      peakRankBadge: rankBadge,
      connectedCount: count,
      latestContest: contests[0] || null,
    };
  }, [perfData?.profile, perfData?.contests]);

  const { latestContestDate, latestContestPlatform } = useMemo(() => {
    if (!latestContest) return { latestContestDate: '', latestContestPlatform: 'No contests yet' };
    let dateStr = '';
    try {
      const d =
        typeof latestContest.contestDate === 'string'
          ? parseISO(latestContest.contestDate)
          : latestContest.contestDate;
      dateStr = format(d, 'MMM d, yyyy');
    } catch {
      dateStr = String(latestContest.contestDate);
    }
    const platLabels: Record<string, string> = {
      leetcode: 'LeetCode',
      codeforces: 'Codeforces',
      codechef: 'CodeChef',
      atcoder: 'AtCoder',
    };
    return {
      latestContestDate: dateStr,
      latestContestPlatform: platLabels[latestContest.platform] || latestContest.platform,
    };
  }, [latestContest]);

  return (
    <div className="max-w-7xl mx-auto w-full pb-20 space-y-10">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-3">
          <div className="text-xs font-mono text-muted-foreground">
            Competitive programming · analytics &amp; radar
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Competitive programming.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[54ch] leading-relaxed">
            Synced ratings, contest history, and upcoming schedules across Codeforces, LeetCode, CodeChef, and AtCoder.
          </p>
        </div>

        <div className="lg:col-span-4 flex flex-wrap items-center lg:justify-end gap-2.5">
          <Link
            href="/cp/contests"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors"
          >
            <span>Contest radar</span>
            <ArrowUpRight className="size-3.5" />
          </Link>

          <ContestAlertPreferencesModal
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <BellRing className="size-3.5" />
                <span>Alerts</span>
              </button>
            }
          />
        </div>
      </header>

      {/* ── 4-column hairline telemetry strip ───────────────────────── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border pb-2 lg:pb-8">
        {/* Composite score */}
        <div className="py-5 lg:py-0 lg:pr-8 flex flex-col justify-between gap-3">
          <span className="text-[11px] font-mono text-muted-foreground">Composite score</span>
          {isLoading ? (
            <Skeleton className="h-10 w-24 rounded-lg" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-bold tracking-[-0.03em] text-foreground tabular-nums leading-none">
                {compositeScore > 0 ? compositeScore : '—'}
              </span>
              <span className="text-xs font-mono text-muted-foreground">/ 100</span>
            </div>
          )}
          <div className="space-y-2">
            <div className="h-[2px] w-full bg-border overflow-hidden">
              <div
                style={{ width: `${Math.min(100, Math.max(0, compositeScore))}%` }}
                className="h-full bg-emerald-500 transition-all duration-500"
              />
            </div>
            <p className="text-[11px] font-mono text-muted-foreground">
              {compositeScore >= 75 ? 'Expert index' : compositeScore >= 50 ? 'Strong index' : 'Unified CP index'}
            </p>
          </div>
        </div>

        {/* Contests attended */}
        <div className="py-5 pl-6 lg:py-0 lg:px-8 flex flex-col justify-between gap-3 border-l border-border lg:border-l-0">
          <span className="text-[11px] font-mono text-muted-foreground">Contests attended</span>
          {isLoading ? (
            <Skeleton className="h-10 w-20 rounded-lg" />
          ) : (
            <span className="font-display text-4xl font-bold tracking-[-0.03em] text-foreground tabular-nums leading-none">
              {totalContests}
            </span>
          )}
          <p className="text-[11px] font-mono text-muted-foreground truncate">
            {latestContestDate ? `${latestContestPlatform} · ${latestContestDate}` : latestContestPlatform}
          </p>
        </div>

        {/* Peak rating */}
        <div className="py-5 lg:py-0 lg:px-8 flex flex-col justify-between gap-3">
          <span className="text-[11px] font-mono text-muted-foreground">Peak rating</span>
          {isLoading ? (
            <Skeleton className="h-10 w-24 rounded-lg" />
          ) : (
            <span className="font-display text-4xl font-bold tracking-[-0.03em] text-foreground tabular-nums leading-none">
              {maxRating > 0 ? maxRating : '—'}
            </span>
          )}
          <p className="text-[11px] font-mono text-muted-foreground truncate capitalize">
            {peakRankBadge ? `${peakPlatform} · ${peakRankBadge}` : peakPlatform}
          </p>
        </div>

        {/* Linked handles */}
        <div className="py-5 pl-6 lg:py-0 lg:pl-8 flex flex-col justify-between gap-3 border-l border-border lg:border-l-0">
          <span className="text-[11px] font-mono text-muted-foreground">Linked handles</span>
          {isLoading ? (
            <Skeleton className="h-10 w-20 rounded-lg" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-bold tracking-[-0.03em] text-foreground tabular-nums leading-none">
                {connectedCount}
              </span>
              <span className="text-xs font-mono text-muted-foreground">/ 4</span>
            </div>
          )}
          <div className="flex items-center gap-3 text-[11px] font-mono">
            {[
              { name: 'CF', dot: 'bg-blue-500', on: Boolean(perfData?.profile?.codeforces?.handle) },
              { name: 'LC', dot: 'bg-amber-500', on: Boolean(perfData?.profile?.leetcode?.username) },
              { name: 'CC', dot: 'bg-orange-500', on: Boolean(perfData?.profile?.codechef?.handle) },
              { name: 'AC', dot: 'bg-cyan-500', on: Boolean(perfData?.profile?.atcoder?.handle) },
            ].map((p) => (
              <span
                key={p.name}
                className={p.on ? 'inline-flex items-center gap-1 text-foreground' : 'inline-flex items-center gap-1 text-muted-foreground/50'}
              >
                <span className={`size-1.5 rounded-full ${p.on ? p.dot : 'bg-muted-foreground/30'}`} />
                {p.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Platform archive shortcuts ──────────────────────────────── */}
      <nav
        aria-label="Practice archives by platform"
        className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-border"
      >
        <span className="text-xs font-mono text-muted-foreground">Problem archives</span>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {PLATFORM_SHORTCUTS.map((p) => (
            <Link
              key={p.slug}
              href={`/cp/${p.slug}`}
              className="group inline-flex items-center gap-2 text-sm font-medium text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <span className={`size-1.5 rounded-full ${p.dot}`} />
              <span>{p.name}</span>
              <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-emerald-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          ))}
        </div>
      </nav>

      {/* ── Linked profiles overview ────────────────────────────────── */}
      <CpProfileOverviewCard profile={perfData?.profile} isLoading={isLoading} />

      {/* ── Rating trajectory chart ─────────────────────────────────── */}
      <RatingProgressChart data={perfData?.chartData || []} />

      {/* ── Contest history ledger ──────────────────────────────────── */}
      {perfData?.contests && perfData.contests.length > 0 && (
        <ContestHistoryTable contests={perfData.contests} />
      )}
    </div>
  );
}
