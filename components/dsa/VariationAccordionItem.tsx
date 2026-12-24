'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { TemplateCodeBlock } from './TemplateCodeBlock';
import { PatternVariation } from '@/types/pattern';
import { MarkdownView } from '@/components/markdown/View';

interface VariationItemProps {
  index?: number;
  variation: PatternVariation;
  patternSlug: string;
  html: string;
  completedIds?: Set<string>;
}

export function VariationAccordionItem({
  index,
  variation,
  patternSlug,
  html,
  completedIds,
}: VariationItemProps) {
  const problems = variation.problems || [];
  const problemCount = problems.length;
  const variationSlug = variation._id || variation.id || '';

  const solvedCount = completedIds
    ? problems.filter((p) => {
        const idStr = p._id ? p._id.toString() : p.id || '';
        return idStr ? completedIds.has(idStr) : false;
      }).length
    : 0;

  const pct = problemCount > 0 ? Math.round((solvedCount / problemCount) * 100) : 0;
  const isCompleted = problemCount > 0 && solvedCount === problemCount;
  const ringRadius = 15;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (pct / 100) * ringCirc;

  return (
    <article className="py-10 space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          {problemCount > 0 && (
            <span
              className="relative inline-flex shrink-0 items-center justify-center mt-0.5 size-9"
              aria-label={`${pct}% mastered`}
            >
              <svg width="36" height="36" className="-rotate-90" aria-hidden="true">
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="2.5"
                  className="stroke-emerald-500/15 dark:stroke-emerald-500/20"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="2.5"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className="stroke-emerald-500 transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <span className="absolute font-mono text-[9px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {isCompleted ? '✓' : pct}
              </span>
            </span>
          )}

          <div className="space-y-2.5 min-w-0">
            <div className="flex items-center gap-3 text-[11px] font-mono">
              {index !== undefined && (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                  {String(index).padStart(2, '0')}
                </span>
              )}
              {isCompleted ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Completed
                </span>
              ) : problemCount > 0 ? (
                <span className="text-muted-foreground tabular-nums">
                  <span className={solvedCount > 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                    {solvedCount}
                  </span>
                  /{problemCount} solved · {pct}%
                </span>
              ) : null}
            </div>

            <h3 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {variation.variation || variation.title}
            </h3>

            {problemCount > 0 && (
              <div className="h-[3px] w-full sm:w-72 rounded-full bg-emerald-500/15 overflow-hidden">
                <div
                  style={{ width: `${pct}%` }}
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                />
              </div>
            )}
          </div>
        </div>

        {problemCount > 0 && (
          <Link
            href={`/dsa/${patternSlug}/${variationSlug}/practice`}
            className="group inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors shrink-0 self-start sm:self-end"
          >
            <span>Practice ({problemCount})</span>
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        )}
      </div>

      {/* Concept / description */}
      {(variation.description || variation.concept) && (
        <div className="leading-relaxed">
          <MarkdownView content={variation.description || variation.concept || ''} />
        </div>
      )}

      {/* Numbered key implementation details */}
      {variation.important_details && variation.important_details.length > 0 && (
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-mono font-semibold text-muted-foreground">
            Key implementation details
          </h4>
          <ul className="divide-y divide-border/60 border-t border-b border-border/60">
            {variation.important_details.map((detail, idx) => (
              <li key={idx} className="flex items-start gap-4 py-3 text-sm">
                <span className="font-mono text-[11px] text-muted-foreground/70 tabular-nums pt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="flex-1 text-foreground/90 leading-relaxed [&_p]:my-0">
                  <MarkdownView content={detail} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Additional notes */}
      {variation.other_relevant_details && (
        <div className="border-l-2 border-border pl-4 py-1 space-y-1">
          <span className="text-[11px] font-mono text-muted-foreground">Notes</span>
          <div className="text-sm text-muted-foreground leading-relaxed [&_p]:my-1">
            <MarkdownView content={variation.other_relevant_details} />
          </div>
        </div>
      )}

      {/* Code template */}
      {(variation.template_code || variation.templateCode) && html && (
        <div className="space-y-1 pt-2">
          <span className="text-[11px] font-mono text-muted-foreground">
            Code template
          </span>
          <TemplateCodeBlock
            code={variation.template_code || variation.templateCode || ''}
            html={html}
          />
        </div>
      )}
    </article>
  );
}
