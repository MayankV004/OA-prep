'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Loader2,
  Plus,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { cpApi } from '@/lib/api/cp';
import { cpQueries } from '@/lib/queries/cp';
import { queryKeys } from '@/lib/query-keys';

interface UserCpProfileData {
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

const PLATFORM_CONFIGS = [
  {
    id: 'codeforces' as const,
    name: 'Codeforces',
    accent: 'bg-sky-500',
    placeholder: 'handle or codeforces.com/profile/handle',
    exampleUrl: 'codeforces.com/profile/handle',
    url: (h: string) => `https://codeforces.com/profile/${h}`,
  },
  {
    id: 'leetcode' as const,
    name: 'LeetCode',
    accent: 'bg-amber-500',
    placeholder: 'username or leetcode.com/u/username',
    exampleUrl: 'leetcode.com/u/username',
    url: (h: string) => `https://leetcode.com/${h}`,
  },
  {
    id: 'codechef' as const,
    name: 'CodeChef',
    accent: 'bg-orange-500',
    placeholder: 'handle or codechef.com/users/handle',
    exampleUrl: 'codechef.com/users/handle',
    url: (h: string) => `https://www.codechef.com/users/${h}`,
  },
  {
    id: 'atcoder' as const,
    name: 'AtCoder',
    accent: 'bg-emerald-500',
    placeholder: 'handle or atcoder.jp/users/handle',
    exampleUrl: 'atcoder.jp/users/handle',
    url: (h: string) => `https://atcoder.jp/users/${h}`,
  },
];

/**
 * Sanitizes input if user pasted a full profile URL
 */
function sanitizeHandleInput(input: string): string {
  let clean = input.trim();
  clean = clean.replace(/\/+$/, '');
  if (clean.includes('/')) {
    const parts = clean.split('/');
    clean = parts[parts.length - 1];
  }
  clean = clean.replace(/^@/, '');
  return clean;
}

export function LinkedHandlesCard() {
  const queryClient = useQueryClient();
  const [inputHandles, setInputHandles] = useState<Record<string, string>>({});
  const [activeError, setActiveError] = useState<Record<string, string>>({});
  const [showGuide, setShowGuide] = useState(false);

  const { data, isLoading } = useQuery(
    cpQueries.handles<{ success: boolean; profile: UserCpProfileData }>()
  );

  const profile = data?.profile;

  const linkMutation = useMutation({
    mutationFn: async ({ platform, handle }: { platform: string; handle: string }) => {
      setActiveError((prev) => ({ ...prev, [platform]: '' }));
      const cleanHandle = sanitizeHandleInput(handle);
      const resData = await cpApi.linkHandle<{ success: boolean; error?: string }>({
        platform,
        handle: cleanHandle,
      });
      if (!resData.success) {
        throw new Error(resData.error || 'Failed to verify handle');
      }
      return resData;
    },
    onSuccess: (_, variables) => {
      setInputHandles((prev) => ({ ...prev, [variables.platform]: '' }));
      queryClient.invalidateQueries({ queryKey: queryKeys.cp.handles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cp.performance() });
    },
    onError: (err: Error, variables) => {
      setActiveError((prev) => ({ ...prev, [variables.platform]: err.message }));
    },
  });

  const unlinkMutation = useMutation({
    mutationFn: ({ platform }: { platform: string }) => cpApi.unlinkHandle(platform),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cp.handles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cp.performance() });
    },
  });

  if (isLoading) {
    return <Skeleton className="h-72 rounded-lg w-full" />;
  }

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-border">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
            Connected Competitive Coding Profiles
          </h3>
          <p className="text-xs text-muted-foreground">
            Link public handles to auto-track ratings, past contest performance, and upsolving queues.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {profile?.compositeScore !== undefined && profile.compositeScore > 0 && (
            <span className="text-xs font-mono tabular-nums text-muted-foreground">
              CP Score:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {profile.compositeScore}/100
              </strong>
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            <HelpCircle className="size-3.5 text-emerald-500" />
            <span>How to Connect?</span>
            {showGuide ? (
              <ChevronUp className="size-3 text-muted-foreground" />
            ) : (
              <ChevronDown className="size-3 text-muted-foreground" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Quick Guide */}
      {showGuide && (
        <div className="p-4 border-l-2 border-emerald-500 bg-surface-sunken/40 text-xs space-y-2 animate-in fade-in duration-200">
          <p className="font-semibold text-foreground">
            How to connect &amp; find your username
          </p>
          <ol className="space-y-1 list-decimal list-inside text-muted-foreground">
            <li>
              <strong className="text-foreground">No passwords required</strong> — contest rankings and ratings are public.
            </li>
            <li>
              <strong className="text-foreground">Paste handle or URL</strong> — copy your username or full profile link into any box below.
            </li>
            <li>
              Click <strong className="text-foreground">Connect</strong> to verify and import your contest rating history.
            </li>
          </ol>
        </div>
      )}

      {/* 2x2 Hairline Platform Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border border border-border rounded-lg overflow-hidden">
        {PLATFORM_CONFIGS.map((cfg) => {
          const dataKey = cfg.id as 'codeforces' | 'leetcode' | 'codechef' | 'atcoder';
          const connectedData = profile?.[dataKey] as
            | {
                handle?: string;
                username?: string;
                rating?: number;
                rank?: string;
                stars?: string;
                topPercentage?: number;
                maxRating?: number;
                lastSyncedAt?: string;
              }
            | undefined;
          const isConnected = Boolean(connectedData?.handle || connectedData?.username);
          const handleValue = connectedData?.handle || connectedData?.username || '';
          const rating = connectedData?.rating ?? 0;
          const isPending =
            linkMutation.isPending && linkMutation.variables?.platform === cfg.id;
          const isUnlinkPending =
            unlinkMutation.isPending && unlinkMutation.variables?.platform === cfg.id;

          return (
            <div
              key={cfg.id}
              className="bg-card p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={cn('size-2 rounded-full shrink-0', cfg.accent)} />
                    <span className="font-display text-sm font-bold text-foreground">
                      {cfg.name}
                    </span>
                    {isConnected ? (
                      <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 uppercase tracking-wider">
                        <Check className="size-2.5 stroke-[3]" /> Verified
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                        Not connected
                      </span>
                    )}
                  </div>

                  {isConnected && (
                    <a
                      href={cfg.url(handleValue)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:text-emerald-500 transition-colors"
                      title="View Public Profile"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </div>

                {isConnected && connectedData ? (
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-mono font-semibold text-foreground truncate">
                        {handleValue}
                      </span>
                      <span className="text-lg font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                        {rating > 0 ? rating : 'Unrated'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-muted-foreground">
                      {connectedData.rank && (
                        <span className="capitalize">{connectedData.rank}</span>
                      )}
                      {connectedData.stars && <span>{connectedData.stars}</span>}
                      {(connectedData.topPercentage ?? 0) > 0 && (
                        <span>Top {connectedData.topPercentage}%</span>
                      )}
                      {(connectedData.maxRating ?? 0) > 0 && (
                        <span className="tabular-nums">Peak {connectedData.maxRating}</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={cfg.placeholder}
                        value={inputHandles[cfg.id] || ''}
                        onChange={(e) =>
                          setInputHandles((prev) => ({ ...prev, [cfg.id]: e.target.value }))
                        }
                        className="flex-1 min-w-0 h-9 px-3 text-xs font-mono bg-surface-sunken/40 border border-border rounded-md focus:outline-none focus:border-emerald-500/60 placeholder:text-muted-foreground/65"
                      />
                      <button
                        type="button"
                        disabled={!inputHandles[cfg.id] || isPending}
                        onClick={() =>
                          linkMutation.mutate({
                            platform: cfg.id,
                            handle: inputHandles[cfg.id] || '',
                          })
                        }
                        className="h-9 px-3.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                      >
                        {isPending ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <>
                            <Plus className="size-3.5" />
                            <span>Connect</span>
                          </>
                        )}
                      </button>
                    </div>

                    <span className="text-[10px] font-mono text-muted-foreground block">
                      Format: {cfg.exampleUrl}
                    </span>

                    {activeError[cfg.id] && (
                      <p className="text-[11px] font-mono text-destructive">
                        {activeError[cfg.id]}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {isConnected && (
                <div className="pt-3 border-t border-border/70 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-muted-foreground">
                    Synced{' '}
                    {connectedData?.lastSyncedAt
                      ? new Date(connectedData.lastSyncedAt).toLocaleDateString()
                      : 'recently'}
                  </span>
                  <button
                    type="button"
                    disabled={isUnlinkPending}
                    onClick={() => unlinkMutation.mutate({ platform: cfg.id })}
                    className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer inline-flex items-center gap-1"
                  >
                    {isUnlinkPending ? <Loader2 className="size-3 animate-spin" /> : 'Unlink'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
