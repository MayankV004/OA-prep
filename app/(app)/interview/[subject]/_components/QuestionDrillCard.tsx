'use client';

import { useState } from 'react';
import { Check, ChevronDown, Copy, Eye, Star } from 'lucide-react';
import { toast } from 'sonner';

import { MarkdownView } from '@/components/markdown/View';
import { cn } from '@/lib/utils';
import type { FlashcardStatus, InterviewQuestion } from '@/types/interview';

interface QuestionDrillCardProps {
  q: InterviewQuestion;
  index: number;
  isDrillMode: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onToggleBookmark: (id: string, current: boolean) => void;
  onQuickStatus: (id: string, status: FlashcardStatus) => void;
}

const DIFF_TEXT = {
  Easy: 'text-emerald-600 dark:text-emerald-400',
  Medium: 'text-amber-600 dark:text-amber-400',
  Hard: 'text-rose-600 dark:text-rose-400',
} as const;

export function QuestionDrillCard({
  q,
  index,
  isDrillMode,
  isOpen,
  onToggle,
  onToggleBookmark,
  onQuickStatus,
}: QuestionDrillCardProps) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const textToCopy = `Question:\n${q.question}\n\nAnswer:\n${q.answer || 'N/A'}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast.success('Question and answer copied.');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleHeaderClick = () => {
    onToggle();
    if (!isOpen) setRevealed(false);
  };

  return (
    <article className={cn('transition-colors', isOpen && 'bg-surface-sunken/25')}>
      <div
        role="button"
        tabIndex={0}
        onClick={handleHeaderClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleHeaderClick();
          }
        }}
        className="group flex w-full items-start justify-between gap-4 py-5 px-1 sm:px-2 text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
        aria-expanded={isOpen}
      >
        <div className="flex items-start gap-4 min-w-0 flex-1">
          <span className="shrink-0 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums pt-1">
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className="space-y-1.5 min-w-0 flex-1">
            <h3 className="font-display text-base sm:text-lg font-semibold text-foreground leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              {q.question}
            </h3>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-muted-foreground">
              {q.difficulty && (
                <span className={cn('font-semibold', DIFF_TEXT[q.difficulty])}>
                  {q.difficulty}
                </span>
              )}
              {q.status && q.status !== 'unseen' && (
                <>
                  <span className="text-border">·</span>
                  <span
                    className={cn(
                      'capitalize',
                      q.status === 'mastered' && 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    )}
                  >
                    {q.status}
                  </span>
                </>
              )}
              {q.companyTags && q.companyTags.length > 0 && (
                <>
                  <span className="text-border">·</span>
                  <span>{q.companyTags.join(', ')}</span>
                </>
              )}
              {q.tags && q.tags.length > 0 && (
                <>
                  <span className="text-border">·</span>
                  <span className="text-muted-foreground/75">
                    {q.tags.map((t) => `#${t}`).join(' ')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(q._id, Boolean(q.bookmarked));
            }}
            aria-label={q.bookmarked ? 'Remove star' : 'Star question'}
            className="p-1.5 rounded-md text-muted-foreground hover:bg-surface-sunken transition-colors cursor-pointer"
          >
            <Star
              className={cn(
                'size-4',
                q.bookmarked ? 'fill-amber-500 text-amber-500' : 'hover:text-amber-500'
              )}
            />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy question and answer"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-sunken transition-colors cursor-pointer"
          >
            {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
          </button>

          <ChevronDown
            className={cn(
              'size-4 ml-1 text-muted-foreground transition-transform duration-200',
              isOpen && 'rotate-180 text-emerald-500'
            )}
          />
        </div>
      </div>

      {isOpen && (
        <div className="pl-8 sm:pl-10 pr-2 pb-6 space-y-4">
          {isDrillMode && !revealed ? (
            <div className="border-l-2 border-emerald-500 pl-5 py-3 space-y-3">
              <p className="text-sm font-medium text-foreground">Self-Test Drill Active</p>
              <p className="text-xs text-muted-foreground max-w-[65ch]">
                Formulate your answer mentally first, then reveal the model answer.
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setRevealed(true);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                <Eye className="size-3.5" />
                <span>Reveal Model Answer</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Model answer
                </span>
                {isDrillMode && (
                  <button
                    type="button"
                    onClick={() => setRevealed(false)}
                    className="text-muted-foreground hover:text-foreground underline cursor-pointer"
                  >
                    Hide again
                  </button>
                )}
              </div>

              {q.keyPoints && q.keyPoints.length > 0 && (
                <div className="border-l-2 border-emerald-500/70 pl-4 py-1 space-y-1">
                  <span className="text-[11px] font-mono text-muted-foreground">Key points</span>
                  <ul className="list-disc list-inside space-y-1 text-sm text-foreground/90">
                    {q.keyPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {q.answer ? (
                <MarkdownView content={q.answer} fontSize="compact" />
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  No model answer provided yet.
                </p>
              )}

              <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs font-mono">
                <span className="text-muted-foreground text-[11px]">Status</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickStatus(q._id, 'learning')}
                    className={cn(
                      'px-3 py-1 rounded-full border text-[11px] transition-colors cursor-pointer',
                      q.status === 'learning'
                        ? 'border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Learning
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickStatus(q._id, 'mastered')}
                    className={cn(
                      'px-3 py-1 rounded-full border text-[11px] transition-colors cursor-pointer',
                      q.status === 'mastered'
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Mastered
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
