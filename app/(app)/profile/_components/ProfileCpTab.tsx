'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { LinkedHandlesCard } from '@/components/cp/LinkedHandlesCard';
import type { ProfileStats } from '../_types';

export function ProfileCpTab({ stats }: { stats: ProfileStats }) {
  const nonStandardPct =
    stats.nonStandard.total > 0
      ? Math.round((stats.nonStandard.completed / stats.nonStandard.total) * 100)
      : 0;
  const cpPct =
    stats.cp.total > 0 ? Math.round((stats.cp.completed / stats.cp.total) * 100) : 0;

  return (
    <div className="space-y-8">
      <LinkedHandlesCard />

      <section className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border border border-border rounded-lg overflow-hidden">
        <Link
          href="/non-standard"
          className="group bg-card p-5 sm:p-6 flex flex-col justify-between gap-5 hover:bg-surface-sunken/35 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                Track
              </span>
              <h4 className="font-display text-lg font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Non-Standard DSA Track
              </h4>
              <p className="text-xs font-mono tabular-nums text-muted-foreground">
                {stats.nonStandard.completed} of {stats.nonStandard.total} solved
              </p>
            </div>
            <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-emerald-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 shrink-0" />
          </div>

          <div className="space-y-2.5">
            <div className="h-[3px] w-full rounded-full bg-surface-sunken overflow-hidden">
              <div
                style={{ width: `${nonStandardPct}%` }}
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono tabular-nums text-muted-foreground">
                {nonStandardPct}% Complete
              </span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Explore
              </span>
            </div>
          </div>
        </Link>

        <Link
          href="/cp"
          className="group bg-card p-5 sm:p-6 flex flex-col justify-between gap-5 hover:bg-surface-sunken/35 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                Track
              </span>
              <h4 className="font-display text-lg font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Competitive Programming Track
              </h4>
              <p className="text-xs font-mono tabular-nums text-muted-foreground">
                {stats.cp.completed} of {stats.cp.total} solved
              </p>
            </div>
            <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-emerald-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 shrink-0" />
          </div>

          <div className="space-y-2.5">
            <div className="h-[3px] w-full rounded-full bg-surface-sunken overflow-hidden">
              <div
                style={{ width: `${cpPct}%` }}
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono tabular-nums text-muted-foreground">
                {cpPct}% Complete
              </span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Explore
              </span>
            </div>
          </div>
        </Link>
      </section>
    </div>
  );
}
