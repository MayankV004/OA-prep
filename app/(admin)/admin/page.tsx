'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow, parseISO } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Mail, RefreshCw } from 'lucide-react';
import { adminQueries } from '@/lib/queries/admin';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface AdminOverviewResponse {
  users: {
    total: number;
    active: number;
    disabled: number;
    admins: number;
    unverified: number;
    newLast7d: number;
    newLast30d: number;
    signupSeries: Array<{ label: string; count: number }>;
  };
  billing: {
    activeSubscribers: number;
    proMonthly: number;
    proAnnual: number;
    oaPass: number;
    canceling: number;
    totalRevenueUsd: number;
    totalRevenueInr: number;
    mrrUsd: number;
    mrrInr: number;
    conversionPct: number;
  };
  attention: {
    pendingFeedback: number;
    highCriticalBugs: number;
    flaggedSubmissions: number;
    suspiciousSubmissions: number;
    pendingInvites: number;
    cancelingSubscriptions: number;
    emptyPatternsCount: number;
    assessmentsMissingHiddenTestsCount: number;
  };
  assessments: {
    total: number;
    totalSubmissions: number;
    submissionsToday: number;
    topAssessments: Array<{
      id: string;
      title: string;
      company: string;
      slug: string;
      attempts: number;
      passRate: number;
      flaggedCount: number;
    }>;
  };
  contentHealth: {
    patternsCount: number;
    emptyPatterns: Array<{ title: string; slug: string }>;
    assessmentsCount: number;
    assessmentsMissingHiddenTests: Array<{ id: string; title: string; slug: string; company: string }>;
    ungroupedQuestions: number;
    topicsCount: number;
    cheatsheetsCount: number;
    nonStandardCount: number;
  };
  system: {
    database: { status: 'connected'; latencyMs: number };
    piston: { status: 'online' | 'offline'; latencyMs: number };
    redis: { configured: boolean; status: 'online' | 'standby' };
  };
  recentActivity: Array<{
    _id: string;
    kind: string;
    entity?: { title?: string; type?: string };
    createdAt: string;
  }>;
  recentWebhooks: Array<{
    _id: string;
    eventId: string;
    provider: string;
    eventType: string;
    receivedAt: string;
  }>;
}

function relativeTime(iso?: string): string {
  if (!iso) return '—';
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return '—';
  }
}

export default function AdminDashboard() {
  const { data, isLoading, isRefetching, error, refetch } = useQuery({
    ...adminQueries.overview<AdminOverviewResponse>(),
    refetchInterval: 60000,
  });

  if (isLoading) {
    return (
      <div className="w-full pb-20 space-y-8">
        <div className="pt-2 pb-6 border-b border-border flex justify-between items-end gap-4">
          <div className="space-y-2">
            <Skeleton className="h-9 w-56 rounded" />
            <Skeleton className="h-4 w-80 rounded" />
          </div>
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>
        <Skeleton className="h-28 w-full rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-64 w-full rounded-lg" />
            <Skeleton className="h-56 w-full rounded-lg" />
          </div>
          <div className="lg:col-span-4 space-y-6">
            <Skeleton className="h-72 w-full rounded-lg" />
            <Skeleton className="h-48 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full border border-border rounded-lg bg-card p-12 text-center space-y-3">
        <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-destructive block">
          Telemetry Error
        </span>
        <h2 className="font-display text-xl font-bold text-foreground">
          Failed to load admin overview
        </h2>
        <p className="text-xs font-mono text-muted-foreground">
          {error instanceof Error ? error.message : 'Unable to aggregate platform metrics.'}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const attentionCount =
    data.attention.flaggedSubmissions +
    data.attention.pendingFeedback +
    data.attention.cancelingSubscriptions +
    data.attention.emptyPatternsCount +
    data.attention.assessmentsMissingHiddenTestsCount;

  const kpis = [
    {
      label: 'Total Users',
      value: data.users.total.toLocaleString(),
      meta: `+${data.users.newLast7d} (7d) · ${data.users.active} active`,
      href: '/admin/users',
    },
    {
      label: 'Active Pro',
      value: data.billing.activeSubscribers.toLocaleString(),
      meta: `${data.billing.conversionPct}% conv · ${data.billing.proMonthly}M / ${data.billing.proAnnual}Y / ${data.billing.oaPass}OA`,
      href: '/admin/billing',
    },
    {
      label: 'Estimated MRR',
      value: data.billing.mrrUsd > 0 ? `$${data.billing.mrrUsd.toLocaleString()}` : `₹${data.billing.mrrInr.toLocaleString()}`,
      meta: `Rev: $${data.billing.totalRevenueUsd.toLocaleString()} · ₹${data.billing.totalRevenueInr.toLocaleString()}`,
      href: '/admin/billing',
    },
    {
      label: 'OA Submissions',
      value: data.assessments.totalSubmissions.toLocaleString(),
      meta: `${data.assessments.submissionsToday} today · ${data.assessments.total} OAs`,
      href: '/admin/content/assessments',
    },
    {
      label: 'Needs Attention',
      value: attentionCount.toLocaleString(),
      meta: `${data.attention.flaggedSubmissions} flagged · ${data.attention.pendingFeedback} feedback`,
      href: data.attention.flaggedSubmissions > 0 ? '/admin/proctoring' : '/admin/feedback',
      warn: attentionCount > 0,
    },
  ];

  const attentionQueue = [
    {
      label: 'Flagged OA Sessions',
      count: data.attention.flaggedSubmissions,
      sub: `${data.attention.suspiciousSubmissions} suspicious`,
      href: '/admin/proctoring',
      tone: 'danger' as const,
    },
    {
      label: 'High / Critical Bugs',
      count: data.attention.highCriticalBugs,
      sub: 'Pending triage',
      href: '/admin/feedback',
      tone: 'danger' as const,
    },
    {
      label: 'Pending Feedback',
      count: data.attention.pendingFeedback,
      sub: 'Awaiting review',
      href: '/admin/feedback',
      tone: 'warn' as const,
    },
    {
      label: 'Pending Invites',
      count: data.attention.pendingInvites,
      sub: 'Active unaccepted links',
      href: '/admin/invites',
      tone: 'neutral' as const,
    },
    {
      label: 'Canceling Subscriptions',
      count: data.attention.cancelingSubscriptions,
      sub: 'End-of-period churn',
      href: '/admin/billing',
      tone: 'warn' as const,
    },
    {
      label: 'Empty DSA Patterns',
      count: data.attention.emptyPatternsCount,
      sub: 'Zero problems attached',
      href: '/admin/content/patterns',
      tone: 'warn' as const,
    },
    {
      label: 'OAs Missing Hidden Tests',
      count: data.attention.assessmentsMissingHiddenTestsCount,
      sub: 'Needs grading suites',
      href: '/admin/content/assessments',
      tone: 'warn' as const,
    },
  ];

  const hasSignups = data.users.signupSeries.some((p) => p.count > 0);

  return (
    <div className="w-full pb-20 space-y-8">
      {/* Header + Live Infra Strip */}
      <header className="pt-1 pb-6 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              MongoDB {data.system.database.latencyMs}ms
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  data.system.piston.status === 'online' ? 'bg-emerald-500' : 'bg-rose-500'
                )}
              />
              Piston {data.system.piston.status.toUpperCase()} ({data.system.piston.latencyMs}ms)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  data.system.redis.status === 'online' ? 'bg-emerald-500' : 'bg-amber-500'
                )}
              />
              Redis {data.system.redis.status.toUpperCase()}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Command <span className="text-emerald-600 dark:text-emerald-400">Overview</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Real-time platform aggregations, review queues, content health, and webhook telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="h-9 px-3 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={cn('size-3.5', isRefetching && 'animate-spin')} />
            <span>Refresh</span>
          </button>

          <Link
            href="/admin/system/runner"
            className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Infra Console</span>
            <ArrowUpRight className="size-3.5 text-muted-foreground" />
          </Link>

          <Link
            href="/admin/invites"
            className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Mail className="size-3.5" />
            <span>Invite User</span>
          </Link>
        </div>
      </header>

      {/* 5-Column Hairline KPI Ledger */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-border border border-border rounded-lg overflow-hidden">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="group bg-card p-5 flex flex-col justify-between gap-2.5 hover:bg-surface-sunken/35 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                {kpi.label}
              </span>
              <ArrowUpRight className="size-3.5 text-muted-foreground/50 group-hover:text-emerald-500 transition-colors" />
            </div>
            <span
              className={cn(
                'font-mono text-2xl font-bold tabular-nums tracking-tight',
                kpi.warn ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
              )}
            >
              {kpi.value}
            </span>
            <span className="text-[11px] font-mono text-muted-foreground leading-snug">
              {kpi.meta}
            </span>
          </Link>
        ))}
      </section>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left (8 cols): Signup Chart + Top OAs + Recent Activity */}
        <div className="lg:col-span-8 space-y-8 min-w-0">
          {/* 8-Week Signup Velocity */}
          <section className="border border-border rounded-lg bg-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-border">
              <div>
                <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                  New Accounts
                </h2>
                <p className="text-xs text-muted-foreground">
                  Exact weekly signups across all {data.users.total.toLocaleString()} accounts (last 8 weeks).
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                +{data.users.newLast30d} last 30d
              </span>
            </div>

            {hasSignups ? (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.users.signupSeries}
                    margin={{ top: 8, right: 4, bottom: 0, left: -24 }}
                  >
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      width={40}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                          <div className="rounded-md border border-border bg-card px-3 py-2 shadow-e3 font-mono text-xs">
                            <div className="text-[10px] text-muted-foreground">Week of {label}</div>
                            <div className="font-bold text-emerald-600 dark:text-emerald-400">
                              {payload[0]?.value ?? 0} signups
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="count" fill="#10b981" radius={[3, 3, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-12 text-center text-xs font-mono text-muted-foreground">
                No signups recorded in the last 8 weeks.
              </p>
            )}
          </section>

          {/* Top Company Assessments */}
          <section className="border border-border rounded-lg bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-foreground">
                Top Attempted Assessments
              </h2>
              <Link
                href="/admin/content/assessments"
                className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Manage OAs ↗
              </Link>
            </div>

            {data.assessments.topAssessments.length > 0 ? (
              <ul className="divide-y divide-border">
                {data.assessments.topAssessments.map((oa) => (
                  <li key={oa.id}>
                    <Link
                      href={`/admin/content/assessments/${oa.id}`}
                      className="px-5 py-3.5 grid grid-cols-12 items-center gap-3 hover:bg-surface-sunken/35 transition-colors"
                    >
                      <div className="col-span-6 sm:col-span-5 min-w-0">
                        <span className="text-xs font-semibold text-foreground block truncate">
                          {oa.title}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground uppercase">
                          {oa.company}
                        </span>
                      </div>
                      <div className="col-span-3 hidden sm:block">
                        <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground mb-1">
                          <span>Pass rate</span>
                          <span className="tabular-nums">{oa.passRate}%</span>
                        </div>
                        <div className="h-[3px] w-full rounded-full bg-surface-sunken overflow-hidden">
                          <div
                            style={{ width: `${oa.passRate}%` }}
                            className="h-full bg-emerald-500 rounded-full"
                          />
                        </div>
                      </div>
                      <span className="col-span-3 sm:col-span-2 text-right font-mono text-xs tabular-nums text-foreground">
                        {oa.attempts} runs
                      </span>
                      <span
                        className={cn(
                          'col-span-3 sm:col-span-2 text-right font-mono text-[11px] tabular-nums',
                          oa.flaggedCount > 0 ? 'text-rose-500 font-semibold' : 'text-muted-foreground'
                        )}
                      >
                        {oa.flaggedCount} flagged
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-10 text-center text-xs font-mono text-muted-foreground">
                No completed OA submissions yet.
              </p>
            )}
          </section>

          {/* Recent Platform Activity */}
          <section className="border border-border rounded-lg bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-foreground">
                Recent Platform Activity
              </h2>
              <Link
                href="/admin/activity"
                className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Full log ↗
              </Link>
            </div>

            {data.recentActivity.length > 0 ? (
              <ul className="divide-y divide-border">
                {data.recentActivity.slice(0, 8).map((act) => (
                  <li
                    key={act._id}
                    className="px-5 py-2.5 flex items-center justify-between gap-4 text-xs hover:bg-surface-sunken/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-foreground truncate">
                        {act.entity?.title || act.kind}
                      </span>
                      <span className="hidden sm:inline text-[10px] font-mono text-muted-foreground shrink-0">
                        {act.kind}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                      {relativeTime(act.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-xs font-mono text-muted-foreground">
                No activity events logged yet.
              </p>
            )}
          </section>
        </div>

        {/* Right Rail (4 cols): Needs Attention + Content Health + Webhooks */}
        <aside className="lg:col-span-4 lg:border-l lg:border-border lg:pl-8 space-y-8 min-w-0">
          {/* Needs Attention Queue */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground font-semibold">
                Needs Attention
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                {attentionCount} open
              </span>
            </div>

            <ul className="divide-y divide-border border-y border-border">
              {attentionQueue.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group py-3 flex items-center justify-between gap-3 hover:bg-surface-sunken/35 px-2 -mx-2 rounded transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-foreground block truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {item.label}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground block">
                        {item.sub}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-mono text-sm font-bold tabular-nums shrink-0',
                        item.count > 0 && item.tone === 'danger'
                          ? 'text-rose-500'
                          : item.count > 0 && item.tone === 'warn'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-muted-foreground'
                      )}
                    >
                      {item.count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Content Health Summary */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground font-semibold">
                Content Inventory
              </h2>
              <Link
                href="/admin/content"
                className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Hub ↗
              </Link>
            </div>

            <dl className="divide-y divide-border/70 border-y border-border/70 text-xs">
              {[
                { label: 'DSA Patterns', value: data.contentHealth.patternsCount, href: '/admin/content/patterns' },
                { label: 'Company OAs', value: data.contentHealth.assessmentsCount, href: '/admin/content/assessments' },
                { label: 'Non-Standard Problems', value: data.contentHealth.nonStandardCount, href: '/admin/content/non-standard' },
                { label: 'Subject Topics', value: data.contentHealth.topicsCount, href: '/admin/content/topics' },
                { label: 'Cheat Sheets', value: data.contentHealth.cheatsheetsCount, href: '/admin/content/cheatsheets' },
                {
                  label: 'Ungrouped Q&A Cards',
                  value: data.contentHealth.ungroupedQuestions,
                  href: '/admin/content/questions',
                  warn: data.contentHealth.ungroupedQuestions > 0,
                },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                  <dt>
                    <Link
                      href={row.href}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {row.label}
                    </Link>
                  </dt>
                  <dd
                    className={cn(
                      'font-mono font-semibold tabular-nums',
                      row.warn ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                    )}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Recent Payment Webhooks */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground font-semibold">
                Payment Webhooks
              </h2>
              <Link
                href="/admin/billing"
                className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Billing ↗
              </Link>
            </div>

            {data.recentWebhooks.length > 0 ? (
              <ul className="divide-y divide-border/70 border-y border-border/70">
                {data.recentWebhooks.slice(0, 6).map((wh) => (
                  <li key={wh._id} className="py-2.5 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-foreground truncate">
                        {wh.eventType}
                      </span>
                      <span className="text-[10px] font-mono uppercase text-emerald-600 dark:text-emerald-400 shrink-0">
                        {wh.provider}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground block">
                      {relativeTime(wh.receivedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-xs font-mono text-muted-foreground border-y border-dashed border-border">
                No webhook deliveries recorded yet.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
