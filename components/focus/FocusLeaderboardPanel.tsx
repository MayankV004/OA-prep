'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { focusApi } from '@/lib/api/focus';
import { queryKeys } from '@/lib/query-keys';
import { Switch } from '@/components/ui/switch';
import { fieldClassName } from '@/components/ui/form-styles';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import type { LeaderboardDisplayMode } from '@/models/focusSettings';

function formatHours(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function FocusLeaderboardPanel() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<'global' | 'college'>('global');
  const [week, setWeek] = useState<'current' | 'previous'>('current');
  const [handleDraft, setHandleDraft] = useState<string | null>(null);

  const { data: settingsData } = useQuery({
    queryKey: queryKeys.focus.settings(),
    queryFn: () => focusApi.getSettings(),
  });

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.focus.leaderboard(scope, week),
    queryFn: () => focusApi.getLeaderboard(scope, week),
  });

  const settings = settingsData?.settings;
  const handleValue = handleDraft ?? settings?.focusHandle ?? '';

  const saveMutation = useMutation({
    mutationFn: (payload: {
      leaderboardOptIn?: boolean;
      leaderboardDisplay?: LeaderboardDisplayMode;
      focusHandle?: string;
    }) => focusApi.saveSettings(payload),
    onSuccess: () => {
      toast.add('Leaderboard privacy updated', { type: 'success' });
      setHandleDraft(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.focus.settings() });
      queryClient.invalidateQueries({ queryKey: ['focus', 'leaderboard'] });
    },
    onError: (err: Error) => toast.add('Update failed', { description: err.message, type: 'error' }),
  });

  return (
    <div className="space-y-6">
      {/* Privacy & Opt-In Strip */}
      <div className="border border-border rounded-lg bg-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Switch
              checked={Boolean(settings?.leaderboardOptIn)}
              onCheckedChange={(checked) => saveMutation.mutate({ leaderboardOptIn: checked })}
              aria-label="Appear on weekly leaderboard"
            />
            <span className="text-sm font-semibold text-foreground">
              Show me on the weekly leaderboard
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Scored with an 8h/day anti-gaming cap + bonus for problems solved during focus blocks. Resets every Monday UTC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={settings?.leaderboardDisplay ?? 'first_initial'}
            onChange={(e) =>
              saveMutation.mutate({
                leaderboardDisplay: e.target.value as LeaderboardDisplayMode,
              })
            }
            aria-label="Display name privacy mode"
            className={cn(fieldClassName, 'w-44 cursor-pointer')}
          >
            <option value="first_initial">First name + initial</option>
            <option value="handle">Custom handle</option>
            <option value="anonymous">Anonymous</option>
          </select>

          {settings?.leaderboardDisplay === 'handle' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate({ focusHandle: handleValue });
              }}
              className="flex items-center gap-1.5"
            >
              <input
                value={handleValue}
                onChange={(e) => setHandleDraft(e.target.value)}
                placeholder="your_handle"
                maxLength={32}
                className={cn(fieldClassName, 'w-36 font-mono')}
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-md border border-border p-0.5 font-mono text-[11px]">
          {(['global', 'college'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={cn(
                'px-3 py-1 rounded transition-colors cursor-pointer capitalize',
                scope === s ? 'bg-muted text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {s === 'global' ? 'Global Top 50' : 'My College'}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-md border border-border p-0.5 font-mono text-[11px]">
          {(['current', 'previous'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWeek(w)}
              className={cn(
                'px-3 py-1 rounded transition-colors cursor-pointer',
                week === w ? 'bg-muted text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {w === 'current' ? 'This week' : 'Last week'}
            </button>
          ))}
        </div>
      </div>

      {scope === 'college' && !data?.userCollege && !isLoading ? (
        <div className="py-12 text-center border border-border rounded-lg bg-card/40 space-y-2">
          <p className="text-sm font-semibold text-foreground">Set your college to compare cohorts</p>
          <p className="text-xs text-muted-foreground">
            Add your college name in your profile to unlock your campus weekly leaderboard.
          </p>
          <Link
            href="/profile"
            className="mt-2 inline-flex h-8 px-4 items-center rounded-md border border-border hover:border-emerald-500/40 text-xs font-semibold text-foreground"
          >
            Open Profile
          </Link>
        </div>
      ) : isLoading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      ) : (data?.entries.length ?? 0) === 0 ? (
        <div className="py-12 text-center border border-border rounded-lg bg-card/40 text-xs text-muted-foreground">
          No opted-in focus sessions recorded for this week yet. Turn on the switch above and complete a block to claim #1.
        </div>
      ) : (
        <div className="border border-border rounded-lg bg-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                <th className="py-3 px-4 w-16">Rank</th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Focus</th>
                <th className="py-3 px-4">Blocks</th>
                <th className="py-3 px-4">Bonus</th>
                <th className="py-3 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 font-mono text-xs tabular-nums">
              {data!.entries.map((entry) => (
                <tr
                  key={`${entry.rank}-${entry.displayName}`}
                  className={cn(entry.isYou && 'bg-emerald-500/10')}
                >
                  <td className="py-3.5 px-4 text-muted-foreground font-semibold">
                    #{entry.rank}
                  </td>
                  <td className="py-3.5 px-4 font-sans">
                    <span className={cn('font-semibold text-sm', entry.isYou ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground')}>
                      {entry.displayName}
                      {entry.isYou ? ' (You)' : ''}
                    </span>
                    {entry.college && (
                      <span className="block text-[11px] font-mono text-muted-foreground">
                        {entry.college}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-foreground">{formatHours(entry.focusMinutes)}</td>
                  <td className="py-3.5 px-4 text-muted-foreground">{entry.sessionsCompleted}</td>
                  <td className="py-3.5 px-4 text-emerald-600 dark:text-emerald-400">
                    +{entry.outputBonus}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-foreground">
                    {entry.totalScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
