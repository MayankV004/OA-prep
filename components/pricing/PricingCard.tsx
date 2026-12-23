'use client';

import React from 'react';
import { ArrowUpRight, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PlanPricingDetail, CheckoutPlanKey, PaymentCurrency } from '@/lib/payments/types';

interface PricingCardProps {
  plan: PlanPricingDetail;
  isPopular?: boolean;
  isCurrentPlan?: boolean;
  isLoading?: boolean;
  discountedPrice?: number;
  currency: PaymentCurrency;
  promoCodeLabel?: string;
  savingsPct?: number;
  onSelect: (planId: CheckoutPlanKey) => void;
}

export function PricingCard({
  plan,
  isPopular = false,
  isCurrentPlan = false,
  isLoading = false,
  discountedPrice,
  currency,
  promoCodeLabel,
  savingsPct,
  onSelect,
}: PricingCardProps) {
  const isOneTime = plan.period === '75_days';
  const isAnnual = plan.period === 'year';
  const basePrice = currency === 'INR' ? plan.priceInr : plan.priceUsd;
  const symbol = currency === 'INR' ? '₹' : '$';
  const hasDiscount = discountedPrice !== undefined && discountedPrice < basePrice;
  const displayPrice = hasDiscount ? discountedPrice : basePrice;

  const formattedBase = basePrice.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US');
  const formattedDisplay = displayPrice.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US');

  const monthlyEquivalent = isAnnual
    ? currency === 'INR'
      ? Math.round(displayPrice / 12).toLocaleString('en-IN')
      : (displayPrice / 12).toFixed(2)
    : null;

  // Replace hardcoded "$7.40/mo" copy when displaying INR or live-adjusted prices
  const cleanDescription = isAnnual
    ? 'Full-year access for campus and off-campus recruitment cycles.'
    : plan.description;

  const statusTag = promoCodeLabel
    ? `${promoCodeLabel} applied`
    : isPopular
      ? savingsPct && savingsPct > 0
        ? `Save ${savingsPct}%`
        : 'Recommended'
      : isOneTime
        ? 'One-time'
        : null;

  return (
    <div
      className={cn(
        'relative flex flex-col justify-between p-6 sm:p-8 lg:px-9 lg:py-10 transition-colors',
        isPopular && 'bg-surface-sunken/35 border-t-2 border-t-emerald-500 lg:-mt-px'
      )}
    >
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
            {isOneTime ? 'OA Season Pass' : isAnnual ? 'BigO Pro · Annual' : 'BigO Pro · Monthly'}
          </h3>
          {statusTag && (
            <span
              className={cn(
                'shrink-0 text-[11px] font-mono',
                promoCodeLabel || isPopular
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-muted-foreground'
              )}
            >
              {statusTag}
            </span>
          )}
        </div>

        <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed min-h-[42px]">
          {cleanDescription}
        </p>

        {/* Price readout */}
        <div className="mt-7 pb-6 border-b border-border/70">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span
              className={cn(
                'font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] leading-none tabular-nums',
                hasDiscount ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
              )}
            >
              {symbol}
              {formattedDisplay}
            </span>
            {hasDiscount && (
              <span className="text-base line-through text-muted-foreground tabular-nums">
                {symbol}
                {formattedBase}
              </span>
            )}
            <span className="text-xs font-mono text-muted-foreground">
              {isOneTime ? '/ 75 days' : isAnnual ? '/ year' : '/ month'}
            </span>
          </div>

          <p className="mt-2 text-xs font-mono text-muted-foreground tabular-nums min-h-[16px]">
            {monthlyEquivalent
              ? `${symbol}${monthlyEquivalent} / month equivalent`
              : isOneTime
                ? 'No recurring charge'
                : 'Cancel anytime'}
          </p>
        </div>

        {/* Capabilities */}
        <ul className="mt-6 space-y-3 text-sm">
          {plan.features
            .filter((feature) => !/credit/i.test(feature))
            .map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <Check
                  className={cn(
                    'size-4 shrink-0 mt-0.5',
                    isPopular
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-muted-foreground'
                  )}
                />
                <span className="text-foreground/90 leading-snug">{feature}</span>
              </li>
            ))}
        </ul>
      </div>

      <div className="mt-9 pt-2">
        {isCurrentPlan ? (
          <button
            type="button"
            disabled
            className="w-full h-10 px-4 rounded-full border border-emerald-500/40 text-xs font-mono font-medium text-emerald-600 dark:text-emerald-400 cursor-default"
          >
            Current plan
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(plan.id)}
            disabled={isLoading}
            className={cn(
              'group w-full h-10 px-4 rounded-full text-xs font-semibold transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center justify-center gap-1.5',
              isPopular
                ? 'bg-emerald-500 text-black hover:bg-emerald-400'
                : 'border border-border text-foreground hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400'
            )}
          >
            {isLoading ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Redirecting...</span>
              </>
            ) : (
              <>
                <span>{isOneTime ? 'Get season pass' : 'Upgrade to Pro'}</span>
                <ArrowUpRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
