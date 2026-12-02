'use client';

import Link from 'next/link';
import { format } from 'date-fns';
import { Activity as ActivityIcon, ArrowRight, Check, Code2, Flame } from 'lucide-react';
import { ActivityHeatmap } from '@/components/dashboard/ActivityHeatmap';
import { cn } from '@/lib/utils';
import type { ActivityItem, ProfileStats } from '../_types';

interface ProfileOverviewTabProps {
  stats: ProfileStats;
  heatmap: Array<{ date: string; count: number }>;
  recentActivity: ActivityItem[];
}

export function ProfileOverviewTab({ stats, heatmap, recentActivity }: ProfileOverviewTabProps) {
  const easyStats = stats.difficultyMix.Easy || { total: 0, completed: 0 };
  const mediumStats = stats.difficultyMix.Medium || { total: 0, completed: 0 };
  const hardStats = stats.difficultyMix.Hard || { total: 0, completed: 0 };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div
          className={cn(
            'lg:col-span-5 p-6 rounded-[28px] sm:rounded-3xl transition-all duration-300 relative flex flex-col justify-between',
            'bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2'
          )}
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Code2 className="size-4" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    Difficulty DNA
                  </h3>
                  <p className="text-2xs font-mono text-muted-foreground">
                    Distribution across cognitive levels
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                Telemetry
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-2xs font-mono text-muted-foreground">
                <span>Solved Ratio</span>
                <span className="text-foreground font-semibold">
                  {stats.grandTotalCompleted} problems
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-surface-sunken dark:bg-white/[0.06] overflow-hidden flex">
                <div
                  style={{
                    width:
                      stats.grandTotalCompleted > 0
                        ? `${(easyStats.completed / stats.grandTotalCompleted) * 100}%`
                        : '0%',
                  }}
                  className="h-full bg-emerald-500"
                  title={`Easy: ${easyStats.completed}`}
                />
                <div
                  style={{
                    width:
                      stats.grandTotalCompleted > 0
                        ? `${(mediumStats.completed / stats.grandTotalCompleted) * 100}%`
                        : '0%',
                  }}
                  className="h-full bg-amber-500"
                  title={`Medium: ${mediumStats.completed}`}
                />
                <div
                  style={{
                    width:
                      stats.grandTotalCompleted > 0
                        ? `${(hardStats.completed / stats.grandTotalCompleted) * 100}%`
                        : '0%',
                  }}
                  className="h-full bg-rose-500"
                  title={`Hard: ${hardStats.completed}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-surface-sunken/70 dark:bg-white/[0.04] text-center">
                <span className="text-2xs font-mono font-bold text-emerald-600 dark:text-emerald-400 block">
                  Easy
                </span>
                <span className="font-mono text-lg font-black text-foreground block my-0.5">
                  {easyStats.completed}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground block">
                  of {easyStats.total}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-surface-sunken/70 dark:bg-white/[0.04] text-center">
                <span className="text-2xs font-mono font-bold text-amber-600 dark:text-amber-400 block">
                  Medium
                </span>
                <span className="font-mono text-lg font-black text-foreground block my-0.5">
                  {mediumStats.completed}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground block">
                  of {mediumStats.total}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-surface-sunken/70 dark:bg-white/[0.04] text-center">
                <span className="text-2xs font-mono font-bold text-rose-500 block">Hard</span>
                <span className="font-mono text-lg font-black text-foreground block my-0.5">
                  {hardStats.completed}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground block">
                  of {hardStats.total}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 flex items-center justify-between text-2xs font-mono text-muted-foreground">
            <span>OA Benchmark</span>
            <span className="text-primary font-bold">Medium-focused drill</span>
          </div>
        </div>

        <div
          className={cn(
            'lg:col-span-7 p-6 rounded-[28px] sm:rounded-3xl transition-all duration-300 relative flex flex-col justify-between',
            'bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2'
          )}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-emerald-500/80" />
                  <span className="size-2.5 rounded-full bg-amber-500/80" />
                  <span className="size-2.5 rounded-full bg-teal-500/80" />
                </div>
                <span className="text-2xs font-mono text-muted-foreground pl-2">
                  candidate-telemetry://consistency.log
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                <Flame className="size-3.5 text-amber-500 fill-amber-500" />
                <span>365-Day Grid</span>
              </div>
            </div>

            <div className="p-3 sm:p-4 rounded-2xl bg-surface-sunken/60 dark:bg-white/[0.02] overflow-hidden">
              <ActivityHeatmap data={heatmap} borderless />
            </div>
          </div>

          <div className="pt-3 mt-3 flex items-center justify-between text-2xs font-mono text-muted-foreground">
            <span>Auto-synchronized</span>
            <span className="text-emerald-500 font-semibold flex items-center gap-1">
              <Check className="size-3" /> Real-time active
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={cn(
            'lg:col-span-7 p-6 rounded-[28px] sm:rounded-3xl transition-all duration-300 relative',
            'bg-card dark:bg-card/50 shadow-e1'
          )}
        >
          <div className="flex items-center justify-between pb-3 mb-2">
            <div className="flex items-center gap-2">
              <ActivityIcon className="size-4 text-primary" />
              <h4 className="font-display text-sm font-bold text-foreground">
                Telemetry Event Stream
              </h4>
            </div>
            <span className="text-2xs font-mono text-muted-foreground">Last 5 actions</span>
          </div>

          {recentActivity.length > 0 ? (
            <div className="space-y-2">
              {recentActivity.slice(0, 5).map((act) => (
                <div
                  key={act._id}
                  className="p-3 rounded-xl bg-surface-sunken/50 dark:bg-white/[0.02] hover:bg-surface-sunken transition-colors flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-2 rounded-full bg-emerald-500 shrink-0 shadow-xs" />
                    <span className="font-medium text-foreground truncate">
                      {act.entity?.title || act.kind.replace('.', ' ')}
                    </span>
                  </div>
                  <span className="text-muted-foreground shrink-0 text-2xs font-mono">
                    {format(new Date(act.createdAt), 'MMM d, h:mm a')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground font-mono py-4 text-center">
              No activity logged yet. Solve your first problem to start the telemetry stream!
            </p>
          )}
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
          <Link href="/dsa" className="group">
            <div
              className={cn(
                'p-4 rounded-2xl sm:rounded-3xl transition-all duration-300 relative',
                'bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2'
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-2xs font-mono uppercase tracking-wider text-muted-foreground">
                    Core Blueprint
                  </span>
                  <h4 className="font-display text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    DSA Patterns Catalog
                  </h4>
                </div>
                <span className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="size-3.5" />
                </span>
              </div>
            </div>
          </Link>

          <Link href="/non-standard" className="group">
            <div
              className={cn(
                'p-4 rounded-2xl sm:rounded-3xl transition-all duration-300 relative',
                'bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2'
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-2xs font-mono uppercase tracking-wider text-muted-foreground">
                    Advanced Archetype
                  </span>
                  <h4 className="font-display text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    Non-Standard OA Track
                  </h4>
                </div>
                <span className="size-8 rounded-full bg-teal-500/10 text-teal-500 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="size-3.5" />
                </span>
              </div>
            </div>
          </Link>

          <Link href="/cp" className="group">
            <div
              className={cn(
                'p-4 rounded-2xl sm:rounded-3xl transition-all duration-300 relative',
                'bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2'
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-2xs font-mono uppercase tracking-wider text-muted-foreground">
                    Competition
                  </span>
                  <h4 className="font-display text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    Competitive Arena
                  </h4>
                </div>
                <span className="size-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="size-3.5" />
                </span>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
