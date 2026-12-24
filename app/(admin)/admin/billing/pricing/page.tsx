'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import type { CheckoutPlanKey } from '@/lib/payments/types';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';

interface PricingPlanData {
  planKey: CheckoutPlanKey;
  name: string;
  badge?: string;
  priceInr: number;
  priceUsd: number;
  period: 'month' | 'year' | '75_days';
  mode: 'subscription' | 'payment';
  description: string;
  features: string[];
  aiCredits: number;
  isActive: boolean;
}

const DEFAULT_PLANS: Record<CheckoutPlanKey, PricingPlanData> = {
  pro_monthly: {
    planKey: 'pro_monthly',
    name: 'BigO Pro (Monthly)',
    badge: '',
    priceInr: 1199,
    priceUsd: 14,
    period: 'month',
    mode: 'subscription',
    description: 'Billed monthly. Cancel anytime with 1 click.',
    features: [
      'Unlimited Company Mock OA Simulators',
      'Recent 60-day company question bank',
      'AI Edge-Case & Failing Input Debugger',
      'Full System Design & Advanced CS deep dives',
      'In-browser Monaco code execution',
    ],
    aiCredits: 100,
    isActive: true,
  },
  pro_annual: {
    planKey: 'pro_annual',
    name: 'BigO Pro (Annual)',
    badge: 'Save 47% — Best Value',
    priceInr: 7499,
    priceUsd: 89,
    period: 'year',
    mode: 'subscription',
    description: 'Equivalent to $7.40/mo. Perfect for full year recruitment cycles.',
    features: [
      'Everything in Pro Monthly',
      'Save 47% over monthly billing',
      'Priority access to new company OA packs',
      'Full season interview revision & flashcards',
      'Exclusive placement prep webinars & community',
    ],
    aiCredits: 1500,
    isActive: true,
  },
  oa_pass: {
    planKey: 'oa_pass',
    name: 'OA Season Pass',
    badge: 'One-Time Purchase',
    priceInr: 3299,
    priceUsd: 39,
    period: '75_days',
    mode: 'payment',
    description: '75 days of full Pro access for your campus placement drive. No recurring auto-charge.',
    features: [
      'Full Pro access for 75 days',
      'No subscription or recurring charges',
      'Target company crash course packs',
      'Timed OA simulator & leaderboard analytics',
    ],
    aiCredits: 250,
    isActive: true,
  },
};

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block';

export default function AdminPricingPage() {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Partial<Record<CheckoutPlanKey, PricingPlanData>>>({});

  const { data, isLoading } = useQuery(
    adminQueries.pricing<{ data: PricingPlanData[] }>()
  );

  const plans = useMemo<Record<CheckoutPlanKey, PricingPlanData>>(() => {
    const merged: Record<CheckoutPlanKey, PricingPlanData> = { ...DEFAULT_PLANS };
    if (data?.data && Array.isArray(data.data)) {
      for (const p of data.data) {
        if (p.planKey && merged[p.planKey]) {
          merged[p.planKey] = {
            ...merged[p.planKey],
            name: p.name,
            badge: p.badge || '',
            priceInr: p.priceInr ?? merged[p.planKey].priceInr,
            priceUsd: p.priceUsd,
            period: p.period,
            mode: p.mode,
            description: p.description || '',
            features: p.features || [],
            aiCredits: p.aiCredits || 100,
            isActive: p.isActive !== undefined ? p.isActive : true,
          };
        }
      }
    }
    return {
      pro_monthly: drafts.pro_monthly ?? merged.pro_monthly,
      pro_annual: drafts.pro_annual ?? merged.pro_annual,
      oa_pass: drafts.oa_pass ?? merged.oa_pass,
    };
  }, [data, drafts]);

  const savePlanMutation = useMutation({
    mutationFn: (plan: PricingPlanData) => adminApi.savePricingPlan(plan),
    onSuccess: (_, plan) => {
      toast.success(`Updated ${plan.name} pricing`);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[plan.planKey];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.pricing() });
      queryClient.invalidateQueries({ queryKey: queryKeys.pricing.plans() });
    },
    onError: (err: Error) => {
      toast.error('Failed to update plan', { description: err.message });
    },
  });

  const handleUpdateField = <K extends keyof PricingPlanData>(
    key: CheckoutPlanKey,
    field: K,
    value: PricingPlanData[K]
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] ?? plans[key]),
        [field]: value,
      },
    }));
  };

  const handleAddFeature = (key: CheckoutPlanKey) => {
    setDrafts((prev) => {
      const base = prev[key] ?? plans[key];
      return {
        ...prev,
        [key]: {
          ...base,
          features: [...base.features, 'New premium feature benefit'],
        },
      };
    });
  };

  const handleRemoveFeature = (key: CheckoutPlanKey, idx: number) => {
    setDrafts((prev) => {
      const base = prev[key] ?? plans[key];
      return {
        ...prev,
        [key]: {
          ...base,
          features: base.features.filter((_, i) => i !== idx),
        },
      };
    });
  };

  const planKeys: CheckoutPlanKey[] = ['pro_monthly', 'pro_annual', 'oa_pass'];
  const dirtyCount = Object.keys(drafts).length;

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-1 pb-6 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/admin/billing"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Subscriptions &amp; Revenue</span>
          </Link>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Pricing &amp; Plans
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Configure INR/USD base rates, plan badges, AI credit allocations, and checkout feature lists.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {dirtyCount > 0 && (
            <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
              {dirtyCount} unsaved {dirtyCount === 1 ? 'plan' : 'plans'}
            </span>
          )}
          <button
            type="button"
            onClick={() => planKeys.forEach((k) => savePlanMutation.mutate(plans[k]))}
            disabled={savePlanMutation.isPending}
            className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {savePlanMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            <span>Save All Plans</span>
          </button>
        </div>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-border border border-border rounded-lg overflow-hidden">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card p-6 space-y-4">
              <Skeleton className="h-6 w-36 rounded" />
              <Skeleton className="h-10 w-full rounded" />
              <Skeleton className="h-10 w-full rounded" />
              <Skeleton className="h-32 w-full rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-border border border-border rounded-lg overflow-hidden items-stretch">
          {planKeys.map((key) => {
            const plan = plans[key];
            const isDirty = Boolean(drafts[key]);

            return (
              <section key={key} className="bg-card p-6 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="pb-4 border-b border-border space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                        {key}
                      </span>
                      <span className="text-[10px] font-mono uppercase tracking-wider font-semibold text-emerald-600 dark:text-emerald-400">
                        {plan.mode}
                        {isDirty ? ' · edited' : ''}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                      {plan.name}
                    </h2>
                  </div>

                  {/* Dual Currency Rates */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className={labelClassName}>INR Rate *</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-foreground">
                          ₹
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={plan.priceInr}
                          onChange={(e) => handleUpdateField(key, 'priceInr', Number(e.target.value))}
                          className={`${fieldClassName} pl-7 font-mono font-bold tabular-nums`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className={labelClassName}>USD Rate *</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-foreground">
                          $
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={plan.priceUsd}
                          onChange={(e) => handleUpdateField(key, 'priceUsd', Number(e.target.value))}
                          className={`${fieldClassName} pl-7 font-mono font-bold tabular-nums`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className={labelClassName}>Display Title</label>
                    <input
                      value={plan.name}
                      onChange={(e) => handleUpdateField(key, 'name', e.target.value)}
                      className={fieldClassName}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className={labelClassName}>Callout Badge</label>
                      <input
                        placeholder="e.g. Best Value"
                        value={plan.badge || ''}
                        onChange={(e) => handleUpdateField(key, 'badge', e.target.value)}
                        className={fieldClassName}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={labelClassName}>AI Credits</label>
                      <input
                        type="number"
                        min={0}
                        value={plan.aiCredits}
                        onChange={(e) => handleUpdateField(key, 'aiCredits', Number(e.target.value))}
                        className={`${fieldClassName} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className={labelClassName}>Subtitle Description</label>
                    <textarea
                      rows={2}
                      value={plan.description}
                      onChange={(e) => handleUpdateField(key, 'description', e.target.value)}
                      className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 resize-none transition-colors"
                    />
                  </div>

                  {/* Feature Bullets */}
                  <div className="space-y-2.5 pt-4 border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className={labelClassName}>Features ({plan.features.length})</span>
                      <button
                        type="button"
                        onClick={() => handleAddFeature(key)}
                        className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="size-3" /> Add
                      </button>
                    </div>

                    <div className="space-y-2">
                      {plan.features.map((feat, fIdx) => (
                        <div key={fIdx} className="flex items-center gap-1.5">
                          <input
                            value={feat}
                            onChange={(e) => {
                              const nextFeats = [...plan.features];
                              nextFeats[fIdx] = e.target.value;
                              handleUpdateField(key, 'features', nextFeats);
                            }}
                            className="flex-1 min-w-0 h-8 px-2.5 rounded-md border border-border bg-surface-sunken/30 text-xs text-foreground outline-none focus:border-emerald-500/70"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveFeature(key, fIdx)}
                            aria-label="Remove feature"
                            className="size-8 shrink-0 rounded-md border border-transparent hover:border-border text-muted-foreground hover:text-destructive inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => savePlanMutation.mutate(plan)}
                  disabled={savePlanMutation.isPending}
                  className="w-full h-9 rounded-md border border-border bg-card hover:bg-surface-sunken/60 hover:border-emerald-500/50 text-xs font-semibold text-foreground transition-colors cursor-pointer disabled:opacity-50"
                >
                  Save {key}
                </button>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
