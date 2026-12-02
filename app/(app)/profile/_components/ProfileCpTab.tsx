'use client';

import Link from 'next/link';
import { ArrowRight, Layers, Trophy } from 'lucide-react';
import { LinkedHandlesCard } from '@/components/cp/LinkedHandlesCard';
import type { ProfileStats } from '../_types';

export function ProfileCpTab({ stats }: { stats: ProfileStats }) {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] sm:rounded-3xl bg-card dark:bg-card/50 shadow-e1 p-6">
        <LinkedHandlesCard />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/non-standard" className="group">
          <div className="p-5 rounded-2xl sm:rounded-3xl transition-all duration-300 relative h-full flex flex-col justify-between bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                  Track
                </span>
                <span className="size-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Layers className="size-3.5" />
                </span>
              </div>
              <h4 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors">
                Non-Standard DSA Track
              </h4>
              <p className="text-xs text-muted-foreground font-mono">
                {stats.nonStandard.completed} of {stats.nonStandard.total} solved
              </p>
            </div>

            <div className="pt-3 mt-3 flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">
                {stats.nonStandard.total > 0
                  ? Math.round((stats.nonStandard.completed / stats.nonStandard.total) * 100)
                  : 0}
                % Complete
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                Explore <ArrowRight className="size-3" />
              </span>
            </div>
          </div>
        </Link>

        <Link href="/cp" className="group">
          <div className="p-5 rounded-2xl sm:rounded-3xl transition-all duration-300 relative h-full flex flex-col justify-between bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                  Track
                </span>
                <span className="size-7 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Trophy className="size-3.5" />
                </span>
              </div>
              <h4 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors">
                Competitive Programming Track
              </h4>
              <p className="text-xs text-muted-foreground font-mono">
                {stats.cp.completed} of {stats.cp.total} solved
              </p>
            </div>

            <div className="pt-3 mt-3 flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">
                {stats.cp.total > 0
                  ? Math.round((stats.cp.completed / stats.cp.total) * 100)
                  : 0}
                % Complete
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                Explore <ArrowRight className="size-3" />
              </span>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
