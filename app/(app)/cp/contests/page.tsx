'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft, BellRing, MailCheck, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';

import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ContestCountdownCard, ContestItemProps } from '@/components/contests/ContestCountdownCard';
import { ContestAlertPreferencesModal } from '@/components/contests/ContestAlertPreferencesModal';
import { cn } from '@/lib/utils';
import { STALE_TIMES } from '@/lib/query-keys';
import { cpApi } from '@/lib/api/cp';
import { cpQueries } from '@/lib/queries/cp';

const PLATFORMS = [
  { id: 'all', label: 'All' },
  { id: 'leetcode', label: 'LeetCode' },
  { id: 'codeforces', label: 'Codeforces' },
  { id: 'codechef', label: 'CodeChef' },
  { id: 'atcoder', label: 'AtCoder' },
  { id: 'hackerearth', label: 'HackerEarth' },
];

export default function ContestsPage() {
  const queryClient = useQueryClient();
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'live' | 'upcoming'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [nowTs] = useState(() => Date.now());

  const userTimezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    } catch {
      return 'Asia/Kolkata';
    }
  }, []);

  const { data, isLoading, isRefetching } = useQuery({
    ...cpQueries.contests<{
      success: boolean;
      count: number;
      contests: ContestItemProps[];
    }>(selectedPlatform),
    staleTime: STALE_TIMES.shared,
    placeholderData: (previousData) => previousData,
  });

  const syncMutation = useMutation({
    mutationFn: () => cpApi.syncContests(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contests'] });
      toast.success('Contests refreshed from LeetCode & Codeforces.');
    },
    onError: (err: Error) => {
      toast.error(err?.message || 'Sync failed');
    },
  });

  const scanMutation = useMutation({
    mutationFn: () => cpApi.scanContestAlerts(),
    onSuccess: (res) => {
      if (res.totalDispatched > 0) {
        toast.success(`Dispatched ${res.totalDispatched} contest alert emails.`);
      } else {
        toast.info(
          `Evaluated ${res.totalEvaluated} contests. None are currently in a reminder window.`
        );
      }
    },
    onError: (err: Error) => {
      toast.error(err?.message || 'Failed to scan alerts');
    },
  });

  const contests = useMemo(() => data?.contests || [], [data]);

  const filteredContests = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return contests.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(query) ||
        c.platform.toLowerCase().includes(query);

      const start = new Date(c.startTime).getTime();
      const end = new Date(c.endTime).getTime();
      const isLive = nowTs >= start && nowTs <= end;

      if (activeTab === 'live') return matchesSearch && isLive;
      if (activeTab === 'upcoming') return matchesSearch && !isLive;
      return matchesSearch;
    });
  }, [contests, searchQuery, activeTab, nowTs]);

  const { liveCount, next24hCount, platformCounts } = useMemo(() => {
    const in24h = nowTs + 24 * 3600 * 1000;
    let live = 0;
    let next24 = 0;
    const counts: Record<string, number> = {};

    for (const c of contests) {
      const start = new Date(c.startTime).getTime();
      const end = new Date(c.endTime).getTime();
      if (nowTs >= start && nowTs <= end) live++;
      if (start > nowTs && start <= in24h) next24++;
      const p = c.platform.toLowerCase();
      counts[p] = (counts[p] || 0) + 1;
    }

    return { liveCount: live, next24hCount: next24, platformCounts: counts };
  }, [contests, nowTs]);

  return (
    <div className="max-w-7xl mx-auto w-full pb-20 space-y-8">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-7 space-y-3">
          <Link
            href="/cp"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Competitive programming</span>
          </Link>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Contest radar.
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground max-w-[52ch] leading-relaxed">
            Live and upcoming competitions across major judges, with optional email reminders.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-wrap items-center lg:justify-end gap-2">
          <button
            type="button"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending || isRefetching}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={cn(
                'size-3.5',
                (syncMutation.isPending || isRefetching) && 'animate-spin text-emerald-500'
              )}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => scanMutation.mutate()}
            disabled={scanMutation.isPending}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors disabled:opacity-50 cursor-pointer"
            title="Scan upcoming contests and dispatch due email alerts"
          >
            <MailCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{scanMutation.isPending ? 'Scanning...' : 'Check alerts'}</span>
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors cursor-pointer"
          >
            <BellRing className="size-3.5" />
            <span>Alerts</span>
          </button>
        </div>
      </header>

      {/* ── Status strip ────────────────────────────────────────────── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border pb-2 lg:pb-6">
        <div className="py-4 lg:py-0 lg:pr-6 space-y-1">
          <span className="text-[11px] font-mono text-muted-foreground">Live now</span>
          <p
            className={cn(
              'font-display text-3xl font-bold tracking-tight tabular-nums',
              liveCount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
            )}
          >
            {liveCount}
          </p>
        </div>

        <div className="py-4 pl-6 lg:py-0 lg:px-6 space-y-1 border-l border-border lg:border-l-0">
          <span className="text-[11px] font-mono text-muted-foreground">Next 24 hours</span>
          <p className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {next24hCount}
          </p>
        </div>

        <div className="py-4 lg:py-0 lg:px-6 space-y-1">
          <span className="text-[11px] font-mono text-muted-foreground">Total tracked</span>
          <p className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {contests.length}
          </p>
        </div>

        <div className="py-4 pl-6 lg:py-0 lg:pl-6 space-y-1 border-l border-border lg:border-l-0">
          <span className="text-[11px] font-mono text-muted-foreground">Timezone</span>
          <p className="font-mono text-sm font-semibold text-foreground truncate pt-1.5" title={userTimezone}>
            {userTimezone}
          </p>
        </div>
      </section>

      {/* ── Filters: underline status tabs + search + platforms ─────── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border">
          <div className="flex items-center gap-6" role="tablist" aria-label="Contest status">
            {(
              [
                { id: 'all', label: `All (${contests.length})` },
                { id: 'live', label: `Live (${liveCount})` },
                { id: 'upcoming', label: `Upcoming (${Math.max(0, contests.length - liveCount)})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative pb-3 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="contest-status-rule"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-emerald-500"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="w-full sm:w-64 pb-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Filter contests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-surface-sunken/40 border-border rounded-md"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {PLATFORMS.map((plat) => {
            const isSelected = selectedPlatform === plat.id;
            const count = plat.id === 'all' ? contests.length : platformCounts[plat.id] || 0;
            return (
              <button
                key={plat.id}
                type="button"
                onClick={() => setSelectedPlatform(plat.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono whitespace-nowrap transition-colors border cursor-pointer',
                  isSelected
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
                )}
              >
                <span>{plat.label}</span>
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Contests grid ───────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-60 rounded-xl w-full" />
          ))}
        </div>
      ) : filteredContests.length === 0 ? (
        <div className="py-16 border-y border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No matching contests</p>
            <p className="text-xs text-muted-foreground">
              Adjust your filters or refresh the feed to check for newly scheduled rounds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedPlatform('all');
              setSearchQuery('');
              setActiveTab('all');
            }}
            className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredContests.map((contest) => (
            <ContestCountdownCard
              key={contest._id || `${contest.platform}-${contest.externalId}`}
              contest={contest}
            />
          ))}
        </div>
      )}

      <ContestAlertPreferencesModal
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
