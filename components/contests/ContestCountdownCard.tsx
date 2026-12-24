'use client';

import { useState, useEffect } from 'react';
import { ArrowUpRight, Calendar } from 'lucide-react';
import { generateGoogleCalendarUrl } from '@/lib/contests/calendar';
import { cn } from '@/lib/utils';

export interface ContestItemProps {
  _id?: string;
  externalId: string;
  platform: 'leetcode' | 'codeforces' | 'codechef' | 'atcoder' | 'hackerearth' | string;
  name: string;
  url: string;
  startTime: string | Date;
  endTime: string | Date;
  durationSeconds: number;
  status: 'UPCOMING' | 'RUNNING' | 'COMPLETED';
}

const PLATFORM_META: Record<string, { label: string; dot: string }> = {
  leetcode: { label: 'LeetCode', dot: 'bg-amber-500' },
  codeforces: { label: 'Codeforces', dot: 'bg-blue-500' },
  codechef: { label: 'CodeChef', dot: 'bg-orange-500' },
  atcoder: { label: 'AtCoder', dot: 'bg-cyan-500' },
  hackerearth: { label: 'HackerEarth', dot: 'bg-emerald-500' },
};

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

function getTimeRemaining(startTimeMs: number, endTimeMs: number) {
  const now = Date.now();
  if (now >= startTimeMs && now <= endTimeMs) {
    const diff = endTimeMs - now;
    return {
      status: 'RUNNING' as const,
      label: 'Remaining',
      days: 0,
      hours: Math.floor(diff / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  }
  if (now > endTimeMs) {
    return { status: 'COMPLETED' as const, label: 'Ended', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diff = startTimeMs - now;
  return {
    status: 'UPCOMING' as const,
    label: 'Starts in',
    days: Math.floor(diff / (3600000 * 24)),
    hours: Math.floor((diff % (3600000 * 24)) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

export function ContestCountdownCard({ contest }: { contest: ContestItemProps }) {
  const startMs = new Date(contest.startTime).getTime();
  const endMs = new Date(contest.endTime).getTime();

  const [time, setTime] = useState(() => getTimeRemaining(startMs, endMs));

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(getTimeRemaining(startMs, endMs));
    }, 1000);
    return () => clearInterval(timer);
  }, [startMs, endMs]);

  const meta = PLATFORM_META[contest.platform.toLowerCase()] || {
    label: contest.platform,
    dot: 'bg-emerald-500',
  };

  const startDate = new Date(contest.startTime);
  const formattedDate = startDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const formattedTime = startDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const googleCalUrl = generateGoogleCalendarUrl({
    title: contest.name,
    description: `Competitive programming contest on ${meta.label}`,
    url: contest.url,
    startTime: new Date(contest.startTime),
    endTime: new Date(contest.endTime),
    platform: contest.platform,
  });

  const isLive = time.status === 'RUNNING';
  const hh = String(time.hours).padStart(2, '0');
  const mm = String(time.minutes).padStart(2, '0');
  const ss = String(time.seconds).padStart(2, '0');

  return (
    <article
      className={cn(
        'group flex flex-col justify-between rounded-xl border bg-card transition-colors',
        isLive
          ? 'border-emerald-500/50'
          : 'border-border hover:border-foreground/25'
      )}
    >
      <div className="p-5 space-y-5">
        {/* Top meta line */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
          <span className="inline-flex items-center gap-2 text-muted-foreground">
            <span className={cn('size-1.5 rounded-full', meta.dot)} />
            <span>{meta.label}</span>
          </span>

          {isLive ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              Live
            </span>
          ) : (
            <span className="text-muted-foreground tabular-nums">
              {formatDuration(contest.durationSeconds)}
            </span>
          )}
        </div>

        {/* Contest name */}
        <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-foreground leading-snug line-clamp-2 min-h-[2.6em]">
          {contest.name}
        </h3>

        {/* Countdown hairline band */}
        <div className="pt-4 border-t border-border/70 flex items-baseline justify-between gap-3">
          <span className="text-[11px] font-mono text-muted-foreground">
            {time.label}
          </span>
          <span
            className={cn(
              'font-mono text-base font-semibold tracking-tight tabular-nums',
              isLive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-foreground'
            )}
          >
            {time.status === 'COMPLETED'
              ? 'Ended'
              : time.days > 0
                ? `${time.days}d ${hh}:${mm}:${ss}`
                : `${hh}:${mm}:${ss}`}
          </span>
        </div>

        <p className="text-xs font-mono text-muted-foreground tabular-nums">
          {formattedDate} · {formattedTime}
        </p>
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-border/70">
        <a
          href={googleCalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
        >
          <Calendar className="size-3.5" />
          <span>Calendar</span>
        </a>

        <a
          href={contest.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'inline-flex items-center gap-1 h-8 px-3.5 rounded-full text-xs font-semibold transition-colors',
            isLive
              ? 'bg-emerald-500 text-black hover:bg-emerald-400'
              : 'border border-border text-foreground hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400'
          )}
        >
          <span>{isLive ? 'Join live' : 'Register'}</span>
          <ArrowUpRight className="size-3.5" />
        </a>
      </div>
    </article>
  );
}
