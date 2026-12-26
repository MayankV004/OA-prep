'use client';

import Link from 'next/link';
import { Pause, Play, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCountdown, useFocusTimer } from './FocusTimerProvider';

export function TopbarTimerPill() {
  const { activeSession, remainingSeconds, isRunning, isPaused, pauseSession, resumeSession } =
    useFocusTimer();

  if (!activeSession) {
    return (
      <Link
        href="/focus"
        aria-label="Open Focus Timer"
        title="Focus Timer"
        className="press grid size-9 shrink-0 place-items-center rounded-lg border border-transparent text-text-secondary transition-colors hover:bg-muted hover:text-foreground outline-none"
      >
        <Timer className="size-4" />
      </Link>
    );
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 h-8 pl-2.5 pr-1 rounded-full border text-xs font-mono tabular-nums transition-colors',
        isRunning
          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
      )}
    >
      <Link href="/focus" className="inline-flex items-center gap-1.5 hover:opacity-80">
        <Timer className="size-3.5 shrink-0" />
        <span className="font-semibold">{formatCountdown(remainingSeconds)}</span>
      </Link>
      <button
        type="button"
        onClick={() => {
          if (isRunning) void pauseSession();
          else if (isPaused) void resumeSession();
        }}
        aria-label={isRunning ? 'Pause focus timer' : 'Resume focus timer'}
        className="grid size-6 place-items-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
      >
        {isRunning ? <Pause className="size-3" /> : <Play className="size-3" />}
      </button>
    </div>
  );
}
