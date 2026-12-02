'use client';

import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatTime } from '../_types';

interface SubmitAssessmentModalProps {
  secondsRemaining: number;
  problemCount: number;
  tabSwitchCount: number;
  largePasteDetected: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function SubmitAssessmentModal({
  secondsRemaining,
  problemCount,
  tabSwitchCount,
  largePasteDetected,
  isSubmitting,
  onClose,
  onConfirm,
}: SubmitAssessmentModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border p-6 rounded-3xl space-y-5 shadow-2xl">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-foreground">Submit Online Assessment?</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Once submitted, your code will be evaluated against hidden test suites and an integrity
            diagnostic report will be generated.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-muted/40 border border-border/40 space-y-2 text-xs font-mono">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Time Remaining:</span>
            <span className="font-bold text-foreground">{formatTime(secondsRemaining)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Questions Completed:</span>
            <span className="font-bold text-foreground">
              {problemCount}/{problemCount}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Tab Switches Logged:</span>
            <span
              className={cn('font-bold', tabSwitchCount > 0 ? 'text-amber-400' : 'text-primary')}
            >
              {tabSwitchCount}
            </span>
          </div>
          {largePasteDetected && (
            <div className="text-amber-400 text-2xs pt-1 border-t border-border/40">
              ⚠️ Large paste operations detected.
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer border border-border bg-card"
          >
            Back to Test
          </button>

          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-xs border-0"
          >
            {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
            <span>{isSubmitting ? 'Grading Test...' : 'Confirm Submission'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
