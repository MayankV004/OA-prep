'use client';

import {
  AlertTriangle,
  Maximize2,
  Minimize2,
  Send,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatTime, type AssessmentProblem } from '../_types';

interface ProctorHeaderProps {
  company: string;
  problems: AssessmentProblem[];
  activeProblemIdx: number;
  secondsRemaining: number;
  tabSwitchCount: number;
  isFullscreen: boolean;
  proctorWarning: string | null;
  onSelectProblem: (idx: number) => void;
  onToggleFullscreen: () => void;
  onDismissWarning: () => void;
  onOpenSubmit: () => void;
}

export function ProctorHeader({
  company,
  problems,
  activeProblemIdx,
  secondsRemaining,
  tabSwitchCount,
  isFullscreen,
  proctorWarning,
  onSelectProblem,
  onToggleFullscreen,
  onDismissWarning,
  onOpenSubmit,
}: ProctorHeaderProps) {
  const isTimeCritical = secondsRemaining < 5 * 60;
  const isTimeWarning = secondsRemaining < 15 * 60;

  return (
    <>
      {proctorWarning && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-lg px-3.5 py-1 rounded-full bg-card/95 border border-amber-500/40 text-amber-300 text-2xs font-mono flex items-center gap-2 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-150">
          <AlertTriangle className="size-3 shrink-0 text-amber-400" />
          <span className="truncate">{proctorWarning}</span>
          <button
            onClick={onDismissWarning}
            className="text-muted-foreground hover:text-foreground font-bold ml-1 px-1 cursor-pointer bg-transparent border-0 text-3xs"
            title="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      <header className="h-14 border-b border-border/80 bg-card/70 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0 z-30">
        {/* Left: Brand & Question Selector */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 pr-3 border-r border-border/60">
            <span className="text-sm font-mono font-black tracking-tight text-foreground">
              {company}
            </span>
            <span className="text-2xs font-mono text-muted-foreground uppercase hidden sm:inline">
              • OA Simulator
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {problems.map((prob, idx) => (
              <button
                key={prob.id}
                onClick={() => onSelectProblem(idx)}
                className={cn(
                  'px-3.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border-0',
                  activeProblemIdx === idx
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                Q{idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Timer, Proctor Violation Counter, Fullscreen & Submit */}
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex items-center gap-1.5 px-3.5 py-1 rounded-xl text-xs font-mono font-bold transition-colors border',
              isTimeCritical
                ? 'bg-red-500/10 text-red-500 border-red-500/30 animate-pulse'
                : isTimeWarning
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                : 'bg-card text-foreground border-border'
            )}
          >
            <Timer className="size-3.5" />
            <span>{formatTime(secondsRemaining)}</span>
          </div>

          <div
            className={cn(
              'hidden sm:flex items-center gap-1.5 px-3.5 py-1 rounded-xl text-2xs font-mono font-semibold border',
              tabSwitchCount > 0
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                : 'bg-card text-muted-foreground border-border/60'
            )}
            title="Tab switches and focus loss are logged"
          >
            <ShieldAlert className="size-3 text-amber-400" />
            <span>Violations: {tabSwitchCount}</span>
          </div>

          <button
            onClick={onToggleFullscreen}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer border-0 bg-transparent hidden md:block"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>

          <button
            onClick={onOpenSubmit}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-2xs border-0"
          >
            <Send className="size-3" />
            <span>Finish Test</span>
          </button>
        </div>
      </header>
    </>
  );
}
