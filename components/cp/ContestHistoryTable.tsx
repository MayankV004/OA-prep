'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

export interface ContestHistoryRecord {
  _id?: string;
  platform: 'codeforces' | 'leetcode' | 'codechef' | 'atcoder';
  contestId: string;
  contestName: string;
  contestUrl: string;
  contestDate: string | Date;
  rank: number;
  totalParticipants?: number;
  problemsSolved?: number;
  totalProblems?: number;
  oldRating: number;
  newRating: number;
  ratingDelta: number;
}

const PLATFORM_META: Record<string, { label: string; dot: string }> = {
  codeforces: { label: 'Codeforces', dot: 'bg-blue-500' },
  leetcode: { label: 'LeetCode', dot: 'bg-amber-500' },
  codechef: { label: 'CodeChef', dot: 'bg-orange-500' },
  atcoder: { label: 'AtCoder', dot: 'bg-cyan-500' },
};

export function ContestHistoryTable({ contests }: { contests: ContestHistoryRecord[] }) {
  const [displayCount, setDisplayCount] = useState(10);

  if (!contests || contests.length === 0) {
    return null;
  }

  const visibleContests = contests.slice(0, displayCount);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-border">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">Contest history</h2>
          <p className="text-xs text-muted-foreground">
            Recorded participations, rank standings, and rating changes.
          </p>
        </div>
        <span className="text-xs font-mono text-muted-foreground tabular-nums">
          {contests.length} logged
        </span>
      </div>

      <div className="overflow-x-auto border-b border-border">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-border text-[11px] font-mono text-muted-foreground">
              <th className="py-3 pr-5 font-normal">Date</th>
              <th className="py-3 pr-5 font-normal">Platform</th>
              <th className="py-3 pr-5 font-normal">Contest</th>
              <th className="py-3 pr-5 font-normal">Rank</th>
              <th className="py-3 pr-5 font-normal">Solved</th>
              <th className="py-3 pr-5 font-normal">Rating</th>
              <th className="py-3 pl-4 font-normal text-right">Delta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {visibleContests.map((c, i) => {
              const meta = PLATFORM_META[c.platform] || {
                label: c.platform,
                dot: 'bg-muted-foreground',
              };

              let formattedDate = 'Recently';
              try {
                const d =
                  typeof c.contestDate === 'string'
                    ? parseISO(c.contestDate)
                    : c.contestDate;
                formattedDate = format(d, 'MMM d, yyyy');
              } catch {
                formattedDate = String(c.contestDate);
              }

              const isPositive = c.ratingDelta > 0;
              const isNegative = c.ratingDelta < 0;

              return (
                <tr
                  key={c._id || `${c.platform}-${c.contestId}-${i}`}
                  className="hover:bg-surface-sunken/30 transition-colors"
                >
                  <td className="py-3.5 pr-5 font-mono text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                    {formattedDate}
                  </td>

                  <td className="py-3.5 pr-5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2 text-xs font-mono text-foreground/90">
                      <span className={cn('size-1.5 rounded-full', meta.dot)} />
                      <span>{meta.label}</span>
                    </span>
                  </td>

                  <td className="py-3.5 pr-5 font-medium text-foreground max-w-sm">
                    <a
                      href={c.contestUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      <span className="line-clamp-1">{c.contestName}</span>
                      <ArrowUpRight className="size-3.5 text-muted-foreground/60 group-hover:text-emerald-500 shrink-0" />
                    </a>
                  </td>

                  <td className="py-3.5 pr-5 font-mono text-xs text-foreground whitespace-nowrap tabular-nums">
                    #{c.rank.toLocaleString()}
                    {c.totalParticipants ? (
                      <span className="text-muted-foreground">
                        {' '}
                        / {c.totalParticipants.toLocaleString()}
                      </span>
                    ) : null}
                  </td>

                  <td className="py-3.5 pr-5 font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground">
                    {c.problemsSolved !== undefined
                      ? `${c.problemsSolved}/${c.totalProblems || 4}`
                      : '—'}
                  </td>

                  <td className="py-3.5 pr-5 font-mono text-xs font-semibold text-foreground whitespace-nowrap tabular-nums">
                    {c.newRating > 0 ? c.newRating : '—'}
                  </td>

                  <td
                    className={cn(
                      'py-3.5 pl-4 font-mono text-xs font-semibold text-right whitespace-nowrap tabular-nums',
                      isPositive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isNegative
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-muted-foreground'
                    )}
                  >
                    {isPositive ? `+${c.ratingDelta}` : c.ratingDelta}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {contests.length > displayCount && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setDisplayCount((prev) => prev + 15)}
            className="text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Show {Math.min(15, contests.length - displayCount)} more ({contests.length - displayCount} remaining)
          </button>
        </div>
      )}
    </section>
  );
}
