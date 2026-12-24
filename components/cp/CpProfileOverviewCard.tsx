'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface UserCpProfileData {
  userId: string;
  codeforces?: {
    handle: string;
    rating: number;
    maxRating: number;
    rank: string;
    avatar?: string;
    lastSyncedAt: string;
  };
  leetcode?: {
    username: string;
    rating: number;
    globalRanking: number;
    topPercentage: number;
    attendedContestsCount: number;
    badge?: string;
    lastSyncedAt: string;
  };
  codechef?: {
    handle: string;
    rating: number;
    stars: string;
    globalRank: number;
    division: string;
    lastSyncedAt: string;
  };
  atcoder?: {
    handle: string;
    rating: number;
    highestRating: number;
    color: string;
    lastSyncedAt: string;
  };
  compositeScore: number;
}

const PLATFORMS = [
  {
    id: 'codeforces' as const,
    name: 'Codeforces',
    dot: 'bg-blue-500',
    url: (h: string) => `https://codeforces.com/profile/${h}`,
  },
  {
    id: 'leetcode' as const,
    name: 'LeetCode',
    dot: 'bg-amber-500',
    url: (h: string) => `https://leetcode.com/${h}`,
  },
  {
    id: 'codechef' as const,
    name: 'CodeChef',
    dot: 'bg-orange-500',
    url: (h: string) => `https://www.codechef.com/users/${h}`,
  },
  {
    id: 'atcoder' as const,
    name: 'AtCoder',
    dot: 'bg-cyan-500',
    url: (h: string) => `https://atcoder.jp/users/${h}`,
  },
];

export function CpProfileOverviewCard({
  profile,
  isLoading,
}: {
  profile?: UserCpProfileData;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return <Skeleton className="h-44 w-full rounded-xl" />;
  }

  const hasAnyConnected = Boolean(
    profile?.codeforces?.handle ||
      profile?.leetcode?.username ||
      profile?.codechef?.handle ||
      profile?.atcoder?.handle
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-border">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">Linked profiles</h2>
          <p className="text-xs text-muted-foreground">
            Synced ratings and standings across competitive programming platforms.
          </p>
        </div>

        <Link
          href="/profile"
          className="group inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors w-fit"
        >
          <span>Manage handles</span>
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>

      {!hasAnyConnected ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6 border-b border-border">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No coding handles linked yet</p>
            <p className="text-xs text-muted-foreground max-w-lg leading-relaxed">
              Connect your Codeforces, LeetCode, CodeChef, or AtCoder handles in your profile to import rating trajectories and contest history.
            </p>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit shrink-0"
          >
            <span>Connect handles</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border border-b border-border">
          {PLATFORMS.map((plat) => {
            const data = profile?.[plat.id] as
              | {
                  handle?: string;
                  username?: string;
                  rating?: number;
                  rank?: string;
                  stars?: string;
                  topPercentage?: number;
                  maxRating?: number;
                  highestRating?: number;
                }
              | undefined;
            const handle = data?.handle || data?.username || '';
            const isConnected = Boolean(handle);
            const rating = data?.rating ?? 0;
            const peak = data?.maxRating ?? data?.highestRating ?? 0;

            return (
              <div
                key={plat.id}
                className={cn(
                  'py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0 flex flex-col justify-between gap-3',
                  !isConnected && 'opacity-70'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground">
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        isConnected ? plat.dot : 'bg-muted-foreground/40'
                      )}
                    />
                    <span>{plat.name}</span>
                  </span>

                  {isConnected ? (
                    <a
                      href={plat.url(handle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${plat.name} profile`}
                      className="text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] font-mono text-muted-foreground/70">Unlinked</span>
                  )}
                </div>

                {isConnected ? (
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs text-muted-foreground truncate">
                        {handle}
                      </span>
                      <span className="font-display text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {rating > 0 ? rating : '—'}
                      </span>
                    </div>

                    <p className="text-[11px] font-mono text-muted-foreground truncate capitalize">
                      {[
                        data?.rank,
                        data?.stars,
                        (data?.topPercentage ?? 0) > 0 ? `Top ${data?.topPercentage}%` : '',
                        peak > 0 && peak !== rating ? `Peak ${peak}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Synced'}
                    </p>
                  </div>
                ) : (
                  <Link
                    href="/profile"
                    className="group inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors w-fit"
                  >
                    <span>Connect</span>
                    <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
