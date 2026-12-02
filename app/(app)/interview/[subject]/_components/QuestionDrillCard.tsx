'use client';

import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  Sparkles,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { MarkdownView } from '@/components/markdown/View';
import { Button } from '@/components/ui/button';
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
    toast.success('Question and answer copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleHeaderClick = () => {
    onToggle();
    if (!isOpen) {
      setRevealed(false);
    }
  };

  const padIndex = String(index + 1).padStart(2, '0');

  return (
    <div
      className={cn(
        'group overflow-hidden rounded-2xl border transition-all duration-200 backdrop-blur-xl',
        isOpen
          ? 'border-emerald-500/40 bg-card shadow-lg shadow-emerald-500/5'
          : 'border-border/30 bg-card/60 hover:bg-card/90 hover:border-border/60 shadow-xs'
      )}
    >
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
        className="flex w-full items-start justify-between gap-4 p-5 text-left transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30"
        aria-expanded={isOpen}
      >
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <span className="shrink-0 font-mono text-xs font-bold px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Q{padIndex}
          </span>
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-base sm:text-lg font-bold text-foreground leading-snug group-hover:text-emerald-400 transition-colors">
                {q.question}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {q.difficulty && (
                <span
                  className={cn(
                    'text-3xs font-semibold px-2 py-0.5 rounded-md uppercase tracking-wider',
                    q.difficulty === 'Easy'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : q.difficulty === 'Medium'
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  )}
                >
                  {q.difficulty}
                </span>
              )}

              {q.status && q.status !== 'unseen' && (
                <span
                  className={cn(
                    'text-3xs font-mono font-semibold px-2 py-0.5 rounded-md uppercase',
                    q.status === 'mastered'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      : 'bg-muted/60 text-muted-foreground border border-border/40'
                  )}
                >
                  {q.status}
                </span>
              )}

              {q.companyTags &&
                q.companyTags.map((comp) => (
                  <span
                    key={comp}
                    className="text-3xs font-mono px-2 py-0.5 rounded-md border border-border/40 bg-muted/40 text-muted-foreground font-medium"
                  >
                    {comp}
                  </span>
                ))}

              {q.tags &&
                q.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-3xs font-mono px-2 py-0.5 rounded-md border border-border/30 bg-muted/20 text-muted-foreground/80"
                  >
                    #{tag}
                  </span>
                ))}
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
            title={q.bookmarked ? 'Remove Star' : 'Star Question'}
            className={cn(
              'p-1.5 rounded-lg border transition-colors cursor-pointer',
              q.bookmarked
                ? 'border-yellow-500/40 bg-yellow-500/15 text-yellow-400'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/80'
            )}
          >
            <Star className={cn('size-3.5', q.bookmarked && 'fill-yellow-400')} />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy question and answer"
            className="p-1.5 rounded-lg border border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-400" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>

          <div
            className={cn(
              'size-7 rounded-lg grid place-items-center border border-border/40 bg-background/50 text-muted-foreground transition-all duration-200',
              isOpen && 'rotate-180 text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
            )}
          >
            <ChevronDown className="size-4" />
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-border/30 bg-card/40 p-5 sm:p-7 space-y-4">
          {isDrillMode && !revealed ? (
            <div className="py-6 px-4 rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/5 text-center space-y-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Self-Test Drill Active</p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Take a moment to formulate your answer mentally or write down key bullet points. When ready, reveal the solution.
                </p>
              </div>
              <Button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setRevealed(true);
                }}
                className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs gap-1.5 shadow-xs"
              >
                <Eye className="size-3.5" />
                Reveal Model Answer
              </Button>
            </div>
          ) : (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <div className="flex items-center justify-between pb-2 border-b border-border/20">
                <span className="text-2xs font-mono uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-1.5">
                  <Sparkles className="size-3" />
                  Model Answer & Explanation
                </span>
                {isDrillMode && (
                  <button
                    type="button"
                    onClick={() => setRevealed(false)}
                    className="text-2xs font-mono text-muted-foreground hover:text-foreground underline"
                  >
                    Hide again
                  </button>
                )}
              </div>

              {q.keyPoints && q.keyPoints.length > 0 && (
                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1.5">
                  <p className="text-2xs font-mono uppercase font-bold text-emerald-400">
                    Key Concepts & Mental Models:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-xs text-foreground/90">
                    {q.keyPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {q.answer ? (
                <div className="pt-1 text-sm">
                  <MarkdownView content={q.answer} fontSize="default" />
                </div>
              ) : (
                <div className="text-center py-6 text-xs text-muted-foreground italic">
                  No model answer provided for this question yet.
                </div>
              )}

              <div className="pt-3 border-t border-border/20 flex items-center justify-between text-xs font-mono">
                <span className="text-muted-foreground text-2xs">Mastery Status:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onQuickStatus(q._id, 'learning')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-2xs transition-all cursor-pointer',
                      q.status === 'learning'
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-400 font-bold'
                        : 'border-border/40 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Learning
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickStatus(q._id, 'mastered')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-2xs transition-all cursor-pointer flex items-center gap-1',
                      q.status === 'mastered'
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 font-bold'
                        : 'border-border/40 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <CheckCircle2 className="size-3" />
                    <span>Mastered</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
