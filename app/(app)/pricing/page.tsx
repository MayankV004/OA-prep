'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Loader2, Lock, Plus, Tag, X } from 'lucide-react';
import { toast } from 'sonner';

import { Input } from '@/components/ui/input';
import { PricingCard } from '@/components/pricing/PricingCard';
import { useSubscription } from '@/hooks/useSubscription';
import {
  PLANS,
  type CheckoutPlanKey,
  type PaymentCurrency,
  type PlanPricingDetail,
} from '@/lib/payments/types';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api/client';
import { pricingApi } from '@/lib/api/pricing';
import { pricingQueries } from '@/lib/queries/pricing';

interface ValidatedPromo {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  description?: string;
}

const COMPARISON_ROWS: {
  feature: string;
  free: string;
  pro: string;
  pass: string;
  lockedOnFree?: boolean;
}[] = [
  {
    feature: 'Core DSA pattern variations',
    free: '19 patterns',
    pro: 'All 172 variations',
    pass: 'All 172 variations',
  },
  {
    feature: 'Timed company OA simulator',
    free: '1 diagnostic',
    pro: 'Unlimited',
    pass: 'Unlimited',
  },
  {
    feature: '60-day verified company questions',
    free: 'Locked',
    pro: 'Full catalog',
    pass: 'Full catalog',
    lockedOnFree: true,
  },
  {
    feature: 'AI edge-case diagnostics',
    free: '3 / day',
    pro: '100 / month',
    pass: '250 total',
  },
  {
    feature: 'CS core curricula (OS, DBMS, CN)',
    free: 'Summaries',
    pro: 'Deep dives',
    pass: 'Deep dives',
  },
  {
    feature: 'Billing model',
    free: 'Free forever',
    pro: 'Cancel anytime',
    pass: 'One-time · 75 days',
  },
];

function PricingContent() {
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get('payment');
  const canceled = searchParams.get('canceled');

  const [billingInterval, setBillingInterval] = useState<'monthly' | 'annual'>('annual');
  const [currency, setCurrency] = useState<PaymentCurrency>('INR');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const {
    plan: currentPlan,
    isPro,
    checkout,
    isCheckingOut,
    cancelSubscription,
    isCancelingSubscription,
  } = useSubscription();

  const { data: pricingData } = useQuery({
    ...pricingQueries.plans(),
    queryFn: () => pricingApi.getPlans().catch(() => ({ success: false, plans: PLANS })),
    staleTime: 60 * 1000,
  });

  const currentPlans = pricingData?.plans || PLANS;
  const symbol = currency === 'INR' ? '₹' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<ValidatedPromo | null>(null);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [isPromoInputOpen, setIsPromoInputOpen] = useState(false);

  const activeProPlan =
    billingInterval === 'annual' ? currentPlans.pro_annual : currentPlans.pro_monthly;

  const monthlyBase =
    currency === 'INR'
      ? currentPlans.pro_monthly.priceInr
      : currentPlans.pro_monthly.priceUsd;
  const annualBase =
    currency === 'INR'
      ? currentPlans.pro_annual.priceInr
      : currentPlans.pro_annual.priceUsd;
  const oaPassPrice =
    currency === 'INR'
      ? currentPlans.oa_pass.priceInr
      : currentPlans.oa_pass.priceUsd;

  const annualSavingsPct =
    monthlyBase > 0 ? Math.max(0, Math.round((1 - annualBase / (monthlyBase * 12)) * 100)) : 0;

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;

    setIsValidatingPromo(true);
    try {
      const data = await pricingApi.validatePromo({
        code: promoInput.trim().toUpperCase(),
        plan: activeProPlan.id,
        currency,
      });

      if (!data.valid) {
        toast.error(data.message || 'Invalid promo code');
        return;
      }

      setAppliedPromo(data);
      toast.success(
        `Promo ${data.code} applied — saved ${symbol}${data.discountAmount.toLocaleString(locale)}`
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to validate promo code');
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    toast.info('Promo code removed');
  };

  const handleSelectPlan = (planKey: CheckoutPlanKey) => {
    checkout(planKey, currency, appliedPromo?.code);
  };

  const getPlanDiscountedPrice = (plan: PlanPricingDetail) => {
    if (!appliedPromo) return undefined;
    const price = currency === 'INR' ? plan.priceInr : plan.priceUsd;
    if (appliedPromo.discountType === 'percentage') {
      const discount = (price * appliedPromo.discountValue) / 100;
      return Math.max(0, Math.round((price - discount) * 100) / 100);
    }
    return Math.max(0, Math.round((price - appliedPromo.discountValue) * 100) / 100);
  };

  const faqs = [
    {
      q: 'How does the OA Season Pass work?',
      a: `It is a single one-time payment of ${symbol}${oaPassPrice.toLocaleString(locale)} for 75 consecutive days of full Pro access. It never auto-renews and is built for 2–3 month campus placement drives.`,
    },
    {
      q: 'Can I cancel my Pro subscription anytime?',
      a: 'Yes. Cancel with one click from your account menu or below. You keep full Pro access until the end of your current prepaid billing cycle.',
    },
    {
      q: 'Which payment methods are supported?',
      a: 'Cashfree supports UPI, Indian debit/credit cards, net banking, and international cards through a hosted, PCI-compliant checkout.',
    },
    {
      q: 'How does the AI edge-case debugger work?',
      a: 'During practice or mock OAs, it inspects failing solutions against hidden boundary conditions and surfaces the minimal input triggering TLE or wrong output without spoiling the solution.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto pb-20">
      {/* Payment feedback notices */}
      {paymentStatus === 'success' && (
        <div className="mb-8 border-l-2 border-emerald-500 bg-surface-sunken/50 px-5 py-4">
          <p className="text-sm font-semibold text-foreground">BigO Pro is active</p>
          <p className="mt-1 text-xs text-muted-foreground">
            All company mock OAs, AI edge-case diagnostics, and full curricula are unlocked.
          </p>
        </div>
      )}

      {canceled && (
        <div className="mb-8 border-l-2 border-amber-500 bg-surface-sunken/50 px-5 py-4">
          <p className="text-sm text-foreground">Checkout canceled. No charges were made.</p>
        </div>
      )}

      {/* ── Editorial header band ─────────────────────────────────── */}
      <header className="pt-2 pb-9 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-7 space-y-3">
          <div className="text-xs font-mono text-muted-foreground">
            BigO · plans &amp; billing
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Simple, honest pricing.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[52ch] leading-relaxed">
            Start free on all 19 patterns. Upgrade when you want unlimited proctored mock OAs and AI edge-case debugging.
          </p>
        </div>

        {/* Right: compact hairline controls */}
        <div className="lg:col-span-5 lg:border-l lg:border-border/70 lg:pl-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Billing interval underline switch */}
            <div className="flex items-center gap-5 border-b border-border/70" role="tablist" aria-label="Billing interval">
              {(
                [
                  { id: 'monthly', label: 'Monthly' },
                  {
                    id: 'annual',
                    label: annualSavingsPct > 0 ? `Annual · Save ${annualSavingsPct}%` : 'Annual',
                  },
                ] as const
              ).map((option) => {
                const active = billingInterval === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setBillingInterval(option.id)}
                    className={cn(
                      'relative pb-2.5 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap',
                      active
                        ? 'text-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {option.label}
                    {active && (
                      <motion.span
                        layoutId="pricing-interval-rule"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-emerald-500"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Currency toggle */}
            <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-[11px] font-mono">
              {(['INR', 'USD'] as PaymentCurrency[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setCurrency(option);
                    setAppliedPromo(null);
                  }}
                  className={cn(
                    'px-2.5 py-1.5 transition-colors cursor-pointer',
                    currency === option
                      ? 'bg-surface-sunken text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {option === 'INR' ? 'INR ₹' : 'USD $'}
                </button>
              ))}
            </div>
          </div>

          {/* Inline promo code control */}
          <div className="min-h-[34px] flex items-center">
            <AnimatePresence mode="wait" initial={false}>
              {appliedPromo ? (
                <motion.div
                  key="promo-applied"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400"
                >
                  <span>
                    {appliedPromo.code} ·{' '}
                    {appliedPromo.discountType === 'percentage'
                      ? `${appliedPromo.discountValue}% off`
                      : `${symbol}${appliedPromo.discountValue.toLocaleString(locale)} off`}
                  </span>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    aria-label="Remove promo code"
                    className="p-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </motion.div>
              ) : isPromoInputOpen ? (
                <motion.form
                  key="promo-form"
                  onSubmit={handleApplyPromo}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center gap-2 w-full max-w-xs"
                >
                  <Input
                    placeholder="PROMO CODE"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    className="font-mono text-xs uppercase h-8 rounded-md bg-surface-sunken/50 border-border"
                    required
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={isValidatingPromo || !promoInput.trim()}
                    className="h-8 px-3 rounded-md text-xs font-semibold bg-emerald-500 text-black hover:bg-emerald-400 transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center justify-center shrink-0"
                  >
                    {isValidatingPromo ? <Loader2 className="size-3.5 animate-spin" /> : 'Apply'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPromoInputOpen(false)}
                    aria-label="Close promo code input"
                    className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </motion.form>
              ) : (
                <motion.button
                  key="promo-trigger"
                  type="button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsPromoInputOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  <Tag className="size-3" />
                  <span>Have a campus or promo code?</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* ── Architectural 3-column pricing ledger ─────────────────── */}
      <section className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border">
        {/* Free Starter */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:px-9 lg:py-10">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
                Free Starter
              </h3>
              <span className="text-[11px] font-mono text-muted-foreground">Always free</span>
            </div>

            <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed min-h-[42px]">
              Core problem patterns, trackers, and CS roadmaps for self-paced study.
            </p>

            <div className="mt-7 pb-6 border-b border-border/70">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] leading-none tabular-nums text-foreground">
                  {symbol}0
                </span>
                <span className="text-xs font-mono text-muted-foreground">/ forever</span>
              </div>
              <p className="mt-2 text-xs font-mono text-muted-foreground min-h-[16px]">
                No card required
              </p>
            </div>

            <ul className="mt-6 space-y-3 text-sm">
              {[
                '19 core DSA pattern trackers',
                'Activity heatmap & streak log',
                'Interview revision flashcards',
                'Competitive programming radar',
                'In-browser code runner',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="size-4 shrink-0 mt-0.5 text-muted-foreground" />
                  <span className="text-foreground/85 leading-snug">{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-9 pt-2">
            <button
              type="button"
              disabled
              className="w-full h-10 px-4 rounded-full border border-border text-xs font-mono font-medium text-muted-foreground cursor-default"
            >
              {currentPlan === 'free' ? 'Current plan' : 'Included free'}
            </button>
          </div>
        </div>

        {/* BigO Pro (Annual / Monthly) */}
        <PricingCard
          plan={activeProPlan}
          isPopular={true}
          isCurrentPlan={
            isPro && (currentPlan === 'pro_monthly' || currentPlan === 'pro_annual')
          }
          isLoading={isCheckingOut}
          discountedPrice={getPlanDiscountedPrice(activeProPlan)}
          currency={currency}
          promoCodeLabel={appliedPromo?.code}
          savingsPct={billingInterval === 'annual' ? annualSavingsPct : undefined}
          onSelect={handleSelectPlan}
        />

        {/* OA Season Pass */}
        <PricingCard
          plan={currentPlans.oa_pass}
          isPopular={false}
          isCurrentPlan={currentPlan === 'oa_pass'}
          isLoading={isCheckingOut}
          discountedPrice={getPlanDiscountedPrice(currentPlans.oa_pass)}
          currency={currency}
          promoCodeLabel={appliedPromo?.code}
          onSelect={handleSelectPlan}
        />
      </section>

      {/* Cancel link for active subscribers */}
      {isPro && (
        <div className="mt-6 text-right">
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Cancel your recurring Cashfree subscription? Access remains active until the current period ends.'
                )
              ) {
                cancelSubscription();
              }
            }}
            disabled={isCancelingSubscription}
            className="text-xs font-mono text-muted-foreground hover:text-destructive underline underline-offset-4 transition-colors cursor-pointer"
          >
            {isCancelingSubscription ? 'Canceling subscription...' : 'Cancel recurring subscription'}
          </button>
        </div>
      )}

      {/* ── Quiet hairline guarantees strip ───────────────────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border border-b border-border">
        {[
          {
            title: 'Secure checkout',
            desc: 'Hosted PCI-compliant Cashfree checkout with 256-bit encryption.',
          },
          {
            title: 'Instant access',
            desc: 'Mock OAs, simulator, and AI diagnostics unlock immediately.',
          },
          {
            title: 'Cancel anytime',
            desc: 'One-click cancellation from your account menu, zero friction.',
          },
        ].map((item) => (
          <div key={item.title} className="py-7 sm:px-8 first:sm:pl-0 last:sm:pr-0 space-y-1.5">
            <h4 className="text-sm font-semibold text-foreground">{item.title}</h4>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-[34ch]">
              {item.desc}
            </p>
          </div>
        ))}
      </section>

      {/* ── Cardless comparison ledger ────────────────────────────── */}
      <section className="mt-20 space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Compare plans
          </h2>
          <p className="text-sm text-muted-foreground">
            Everything included across Free, Pro, and OA Season Pass.
          </p>
        </div>

        <div className="overflow-x-auto border-t border-b border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] font-mono text-muted-foreground">
                <th className="py-3.5 pr-6 font-normal">Capability</th>
                <th className="py-3.5 px-4 font-normal">Free</th>
                <th className="py-3.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                  BigO Pro
                </th>
                <th className="py-3.5 pl-4 font-normal text-right">Season Pass</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 text-xs sm:text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-surface-sunken/30 transition-colors">
                  <td className="py-4 pr-6 font-medium text-foreground">{row.feature}</td>
                  <td className="py-4 px-4 font-mono text-muted-foreground whitespace-nowrap">
                    {row.lockedOnFree ? (
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground/75">
                        <Lock className="size-3" />
                        <span>{row.free}</span>
                      </span>
                    ) : (
                      row.free
                    )}
                  </td>
                  <td className="py-4 px-4 font-mono font-medium text-foreground whitespace-nowrap">
                    {row.pro}
                  </td>
                  <td className="py-4 pl-4 font-mono text-muted-foreground text-right whitespace-nowrap">
                    {row.pass}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Animated hairline FAQ (matches landing & contact) ─────── */}
      <section className="mt-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Questions.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Quick answers on billing, cancellations, and placement passes.
          </p>
        </div>

        <div className="lg:col-span-8 border-t border-border divide-y divide-border">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            const panelId = `pricing-faq-${idx}`;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="group w-full flex items-center justify-between gap-6 py-5 text-left cursor-pointer outline-none"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="text-xs font-mono text-muted-foreground/70 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span
                      className={cn(
                        'text-sm sm:text-base font-semibold tracking-tight transition-colors',
                        isOpen
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                      )}
                    >
                      {faq.q}
                    </span>
                  </div>

                  <motion.span
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className={cn(
                      'shrink-0 size-7 rounded-full border flex items-center justify-center transition-colors',
                      isOpen
                        ? 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                        : 'border-border text-muted-foreground group-hover:border-foreground/30 group-hover:text-foreground'
                    )}
                  >
                    <Plus className="size-3.5" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <motion.p
                        initial={{ y: -6 }}
                        animate={{ y: 0 }}
                        exit={{ y: -6 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="pl-8 sm:pl-9 pr-10 pb-5 text-sm text-muted-foreground leading-relaxed max-w-[60ch]"
                      >
                        {faq.a}
                      </motion.p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
          <Loader2 className="size-6 animate-spin text-emerald-500" />
          <span className="text-xs font-mono text-muted-foreground">Loading plans...</span>
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
