'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface PaywallModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  featureTitle?: string;
  featureDescription?: string;
}

export function PaywallModal({
  open,
  onOpenChange,
  featureTitle = 'This feature requires BigO Pro',
  featureDescription = 'Unlock unlimited company mock assessments, AI edge-case debugging, and recent placement questions.',
}: PaywallModalProps) {
  const perks = [
    'Real-world timed OA simulator with proctoring emulation',
    'AI debugger: discover the exact failing inputs for your code',
    'Verified OA question bank from top tech companies (last 60 days)',
    'Full System Design, DevOps, and Advanced CS curriculum',
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 py-5 border-b border-border space-y-2 text-left">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400 font-semibold">
            Pro Required
          </span>
          <DialogTitle className="text-lg font-display font-bold tracking-tight text-foreground">
            {featureTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {featureDescription}
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-4">
          <ul className="divide-y divide-border/70">
            {perks.map((perk, i) => (
              <li key={i} className="py-2.5 flex items-start gap-2.5 text-xs text-foreground/90">
                <Check className="size-3.5 text-emerald-500 shrink-0 mt-0.5 stroke-[2.5]" />
                <span className="leading-relaxed">{perk}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="px-6 py-4 border-t border-border bg-surface-sunken/25 space-y-3">
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <Link
              href="/pricing"
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>View Plans</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="text-center sm:text-right">
            <Link
              href="/pricing"
              onClick={() => onOpenChange(false)}
              className="text-[11px] font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 underline underline-offset-4 transition-colors"
            >
              Have a campus coupon? Redeem on Pricing
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
