'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { CreditCard, Plus } from 'lucide-react';
import { formatDistanceToNow, format, parseISO } from 'date-fns';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { Skeleton } from '@/components/ui/skeleton';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const RevenueTrendChart = dynamic(
  () => import('@/components/admin/RevenueTrendChart').then((m) => m.RevenueTrendChart),
  {
    loading: () => <Skeleton className="h-[260px] w-full rounded-lg" />,
    ssr: false,
  }
);

interface SubscriptionRow {
  _id: string;
  userId: string | null;
  userName: string;
  userEmail: string;
  plan: 'free' | 'pro_monthly' | 'pro_annual' | 'oa_pass' | 'campus';
  status: 'active' | 'canceled' | 'past_due' | 'expired' | 'trialing';
  provider: 'cashfree' | 'mock' | 'manual';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  aiCreditsQuota: number;
  aiCreditsUsed: number;
  promoCode: string | null;
  paidAmount: number | null;
  currency: 'INR' | 'USD' | null;
  grantedByAdmin: boolean;
  updatedAt: string;
}

interface BillingApiResponse {
  stats: {
    totalActiveSubscribers: number;
    proMonthlyCount: number;
    proAnnualCount: number;
    oaPassCount: number;
    totalPromos: number;
    totalRedemptions: number;
    totalRevenueUsd: number;
    totalRevenueInr: number;
    mrrUsd: number;
    mrrInr: number;
    revenueTrend: {
      date: string;
      revenue: number;
      cumulativeRevenue: number;
      revenueInr?: number;
      cumulativeRevenueInr?: number;
    }[];
  };
  data: SubscriptionRow[];
}

const PLAN_LABELS: Record<string, string> = {
  pro_monthly: 'Pro Monthly',
  pro_annual: 'Pro Annual',
  oa_pass: 'OA Pass',
  free: 'Free Core',
  campus: 'Campus',
};

export default function AdminBillingPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');

  const [isGrantOpen, setIsGrantOpen] = useState(false);
  const [grantUserId, setGrantUserId] = useState('');
  const [grantPlan, setGrantPlan] = useState<'pro_monthly' | 'pro_annual' | 'oa_pass'>('pro_monthly');
  const [grantDurationDays, setGrantDurationDays] = useState(30);

  const { data, isLoading, error } = useQuery(
    adminQueries.billing<BillingApiResponse>(planFilter)
  );

  const grantMutation = useMutation({
    mutationFn: (payload: {
      userId: string;
      action: 'grant' | 'revoke';
      plan?: string;
      durationDays?: number;
    }) => adminApi.grantSubscription<{ message?: string }>(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Updated subscription status');
      setIsGrantOpen(false);
      setGrantUserId('');
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.billing() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
    },
    onError: (err: Error) => {
      toast.error('Action failed', { description: err.message });
    },
  });

  const stats = data?.stats || {
    totalActiveSubscribers: 0,
    proMonthlyCount: 0,
    proAnnualCount: 0,
    oaPassCount: 0,
    totalPromos: 0,
    totalRedemptions: 0,
    totalRevenueUsd: 0,
    totalRevenueInr: 0,
    mrrUsd: 0,
    mrrInr: 0,
    revenueTrend: [],
  };

  const rows = (data?.data || []).filter((row) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      row.userName.toLowerCase().includes(q) ||
      row.userEmail.toLowerCase().includes(q) ||
      row.userId?.toLowerCase().includes(q) ||
      (row.promoCode && row.promoCode.toLowerCase().includes(q))
    );
  });

  const columns: Column<SubscriptionRow>[] = [
    {
      id: 'user',
      header: 'Subscriber',
      primary: true,
      sortValue: (row) => row.userName,
      cell: (row) => (
        <div className="min-w-0">
          <span className="text-xs font-semibold text-foreground block truncate">
            {row.userName}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground block truncate">
            {row.userEmail}
          </span>
        </div>
      ),
    },
    {
      id: 'plan',
      header: 'Plan',
      sortValue: (row) => row.plan,
      cell: (row) => (
        <div className="flex items-center gap-2 font-mono text-xs">
          <span
            className={cn(
              'font-semibold',
              row.plan === 'free' ? 'text-muted-foreground' : 'text-emerald-600 dark:text-emerald-400'
            )}
          >
            {PLAN_LABELS[row.plan] || row.plan}
          </span>
          {row.grantedByAdmin && (
            <span className="text-[10px] text-muted-foreground">[Admin]</span>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.status === 'active' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
          )}
        >
          {row.status}
        </span>
      ),
    },
    {
      id: 'promo',
      header: 'Promo / Paid',
      hideBelow: 'md',
      sortValue: (row) => row.promoCode || '',
      cell: (row) =>
        row.promoCode || row.paidAmount !== null ? (
          <span className="font-mono text-xs text-foreground">
            {row.promoCode ? (
              <span className="text-amber-600 dark:text-amber-400 font-semibold mr-1.5">
                {row.promoCode}
              </span>
            ) : null}
            {row.paidAmount !== null && (
              <span className="text-muted-foreground tabular-nums">
                {row.currency === 'INR' ? '₹' : '$'}
                {row.paidAmount}
              </span>
            )}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: 'expires',
      header: 'Period End',
      hideBelow: 'lg',
      sortValue: (row) => row.currentPeriodEnd,
      cell: (row) => (
        <div className="font-mono text-xs">
          <span className="text-foreground block">
            {row.currentPeriodEnd ? format(parseISO(row.currentPeriodEnd), 'MMM dd, yyyy') : '—'}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {row.currentPeriodEnd
              ? formatDistanceToNow(parseISO(row.currentPeriodEnd), { addSuffix: true })
              : ''}
          </span>
        </div>
      ),
    },
    {
      id: 'provider',
      header: 'Provider',
      hideBelow: 'lg',
      sortValue: (row) => row.provider,
      cell: (row) => (
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {row.provider}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-1 pb-6 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Subscriptions &amp; Revenue
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Active subscribers, currency-separated revenue trajectories, and manual Pro access grants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/admin/billing/pricing"
            className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center transition-colors"
          >
            Pricing &amp; Plans
          </Link>
          <Link
            href="/admin/billing/promos"
            className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center transition-colors"
          >
            Promo Codes
          </Link>
          <button
            type="button"
            onClick={() => setIsGrantOpen(true)}
            className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Grant Pro</span>
          </button>
        </div>
      </header>

      {/* Hairline KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-lg overflow-hidden">
        <div className="bg-card p-5 space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
            Gross Revenue (USD)
          </span>
          <span className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 block">
            ${(stats.totalRevenueUsd || 0).toLocaleString()}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground block">
            MRR ${(stats.mrrUsd || 0).toLocaleString()}/mo
          </span>
        </div>

        <div className="bg-card p-5 space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
            Gross Revenue (INR)
          </span>
          <span className="font-mono text-2xl font-bold tabular-nums text-foreground block">
            ₹{(stats.totalRevenueInr || 0).toLocaleString()}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground block">
            MRR ₹{(stats.mrrInr || 0).toLocaleString()}/mo
          </span>
        </div>

        <div className="bg-card p-5 space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
            Active Subscribers
          </span>
          <span className="font-mono text-2xl font-bold tabular-nums text-foreground block">
            {stats.totalActiveSubscribers}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground block">
            {stats.proMonthlyCount} Monthly · {stats.proAnnualCount} Annual
          </span>
        </div>

        <div className="bg-card p-5 space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
            OA Passes &amp; Promos
          </span>
          <span className="font-mono text-2xl font-bold tabular-nums text-foreground block">
            {stats.oaPassCount}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground block">
            {stats.totalRedemptions} redemptions · {stats.totalPromos} codes
          </span>
        </div>
      </section>

      {/* Revenue Progression */}
      <section className="border border-border rounded-lg bg-card p-5 sm:p-6">
        {isLoading ? (
          <Skeleton className="h-[260px] w-full rounded-lg" />
        ) : (
          <RevenueTrendChart
            data={stats.revenueTrend || []}
            totalRevenue={stats.totalRevenueUsd || 0}
            totalRevenueInr={stats.totalRevenueInr || 0}
            mrr={stats.mrrUsd || 0}
            mrrInr={stats.mrrInr || 0}
          />
        )}
      </section>

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search subscriber, email, or promo code…"
        exportFilename="admin-subscriptions"
        emptyTitle="No subscriptions found"
        emptyDescription="Paid subscribers and admin access grants will appear here."
        emptyIcon={CreditCard}
        filters={
          <select
            aria-label="Filter by plan"
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-surface-sunken/40 px-3 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70 cursor-pointer"
          >
            <option value="all">All Plans</option>
            <option value="pro_monthly">Pro Monthly</option>
            <option value="pro_annual">Pro Annual</option>
            <option value="oa_pass">OA Season Pass</option>
            <option value="free">Free Core Tier</option>
          </select>
        }
        rowActions={(row) =>
          row.plan !== 'free' && row.status === 'active' ? (
            <button
              type="button"
              className="text-xs font-mono text-rose-500 hover:underline cursor-pointer"
              onClick={() => {
                if (row.userId && confirm(`Revoke Pro access for ${row.userName}?`)) {
                  grantMutation.mutate({ userId: row.userId, action: 'revoke' });
                }
              }}
            >
              Revoke
            </button>
          ) : (
            <button
              type="button"
              className="text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              onClick={() => {
                if (row.userId) {
                  setGrantUserId(row.userId);
                  setIsGrantOpen(true);
                }
              }}
            >
              Grant Pro
            </button>
          )
        }
        pageSize={15}
      />

      {/* Grant Pro Dialog */}
      <Dialog open={isGrantOpen} onOpenChange={setIsGrantOpen}>
        <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-border space-y-1">
            <DialogTitle className="font-display text-base font-bold">
              Grant Manual Pro Access
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Upgrade a candidate account directly without checkout.
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                User ID *
              </label>
              <input
                placeholder="Mongo ObjectId"
                value={grantUserId}
                onChange={(e) => setGrantUserId(e.target.value)}
                required
                className="w-full h-9 px-3 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                  Plan
                </label>
                <select
                  value={grantPlan}
                  onChange={(e) =>
                    setGrantPlan(e.target.value as 'pro_monthly' | 'pro_annual' | 'oa_pass')
                  }
                  className="w-full h-9 rounded-md border border-border bg-surface-sunken/40 px-3 text-xs text-foreground focus:outline-none focus:border-emerald-500/70"
                >
                  <option value="pro_monthly">Pro Monthly</option>
                  <option value="pro_annual">Pro Annual</option>
                  <option value="oa_pass">OA Season Pass</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                  Duration (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={grantDurationDays}
                  onChange={(e) => setGrantDurationDays(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70"
                />
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-border bg-surface-sunken/25 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsGrantOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!grantUserId || grantMutation.isPending}
              onClick={() =>
                grantMutation.mutate({
                  userId: grantUserId,
                  action: 'grant',
                  plan: grantPlan,
                  durationDays: grantDurationDays,
                })
              }
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {grantMutation.isPending ? 'Granting...' : 'Grant Access'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
