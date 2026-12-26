'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ArrowUpRight, BellRing } from 'lucide-react';
import { ContestAlertPreferencesModal } from '@/components/contests/ContestAlertPreferencesModal';
import { subscriptionApi } from '@/lib/api/subscription';
import { cn } from '@/lib/utils';

const PLAN_LABELS: Record<string, string> = {
  free: 'Free Tier',
  pro_monthly: 'BigO Pro Monthly',
  pro_annual: 'BigO Pro Annual',
  oa_pass: 'OA Season Pass',
  campus: 'Campus Partner',
};

export function ProfileSettingsTab() {
  const { data } = useQuery({
    queryKey: ['subscription'],
    queryFn: () => subscriptionApi.getSubscription(),
    staleTime: 60 * 1000,
  });

  const ent = data?.entitlement;
  const quota = ent?.aiCreditsQuota ?? 10;
  const used = ent?.aiCreditsUsed ?? 0;
  const remaining = ent?.aiCreditsRemaining ?? Math.max(0, quota - used);
  const creditPct = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;

  const specs = [
    {
      index: '01',
      title: 'Multi-Platform',
      description: 'LeetCode, Codeforces, CodeChef, and AtCoder schedules synced in one feed.',
    },
    {
      index: '02',
      title: 'Flexible Timing',
      description: 'Choose automated reminders 24 hours, 2 hours, or 30 minutes before start.',
    },
    {
      index: '03',
      title: 'Calendar Ready',
      description: 'One-click Google Calendar links with local timezone offsets and divisions.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── Subscription & AI Credits Ledger ───────────────────────── */}
      <section className="border border-border rounded-lg bg-card overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
                {ent?.planDetail?.name || PLAN_LABELS[ent?.plan ?? 'free'] || 'Free Tier'}
              </h3>
              <span
                className={cn(
                  'font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border',
                  ent?.isPro
                    ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                    : 'border-border text-muted-foreground'
                )}
              >
                {ent?.status ?? 'active'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-mono">
              {ent?.expiresAt && ent?.plan !== 'free'
                ? `${ent.cancelAtPeriodEnd ? 'Ends' : 'Renews'} ${format(new Date(ent.expiresAt), 'MMM d, yyyy')}`
                : 'No recurring billing active.'}
              {ent?.subscriptionId ? ` · Ref ${ent.subscriptionId.slice(-8)}` : ''}
            </p>
          </div>

          <Link
            href="/pricing"
            className="h-9 px-4 rounded-md border border-border hover:border-emerald-500/40 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <span>{ent?.isPro ? 'Manage Plan' : 'Upgrade to Pro'}</span>
            <ArrowUpRight className="size-3.5 text-muted-foreground" />
          </Link>
        </div>

        <div className="p-5 sm:p-6 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground">AI Debugging &amp; Notes Credits</span>
            <span className="text-foreground tabular-nums">
              {used} / {quota} used ·{' '}
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {remaining} left
              </span>
            </span>
          </div>
          <div className="h-[3px] w-full bg-border overflow-hidden rounded-full">
            <div
              style={{ width: `${creditPct}%` }}
              className={cn(
                'h-full rounded-full transition-all duration-300',
                creditPct >= 90 ? 'bg-rose-500' : 'bg-emerald-500'
              )}
            />
          </div>
        </div>
      </section>

      {/* ── Contest Radar & Email Alerts ───────────────────────────── */}
      <section className="border border-border rounded-lg bg-card overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
              Contest Radar &amp; Email Alerts
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Automated reminders before LeetCode, Codeforces, CodeChef, and AtCoder contests directly in your inbox.
            </p>
          </div>

          <ContestAlertPreferencesModal
            trigger={
              <button
                type="button"
                className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <BellRing className="size-3.5" />
                <span>Configure Radar</span>
              </button>
            }
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          {specs.map((item) => (
            <div key={item.index} className="p-5 sm:p-6 space-y-2">
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold tracking-[0.14em]">
                {item.index}
              </span>
              <h4 className="font-display text-sm font-bold text-foreground">{item.title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
