'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Check } from '@/components/animate-ui/icons/check';
import { ArrowRight } from '@/components/animate-ui/icons/arrow-right';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const COMPARISON_ROWS = [
  {
    topic: 'Problem recall',
    before: 'Memorized code breaks on the first constraint twist.',
    after: '19 reusable invariants across 172 variations.',
  },
  {
    topic: 'Time pressure',
    before: 'Untimed practice leaves no pacing under 45-min clocks.',
    after: 'Timed company OA mocks with hidden test suites.',
  },
  {
    topic: 'CS fundamentals',
    before: 'Scattered notes across OS, DBMS, and Networks.',
    after: 'Revision sheets and spaced-repetition flashcards.',
  },
  {
    topic: 'Edge cases',
    before: 'Passes samples, fails overflow and empty-input checks.',
    after: 'Verified boundary checklists built into every pattern.',
  },
];

const INTUITION_TRIGGERS = [
  {
    problem: 'Longest substring without repeating characters',
    traditional: 'Nested loops O(N^2) or guessing memorized code.',
    bigo: 'Sliding Window + Hash Map. O(N) time.',
  },
  {
    problem: 'Next warmer day for every temperature',
    traditional: 'Pairwise scan O(N^2) or off-by-one reverse loop.',
    bigo: 'Monotonic decreasing stack. O(N) time.',
  },
  {
    problem: 'Course schedule with prerequisites',
    traditional: 'Ad-hoc DFS that misses cycles or components.',
    bigo: "Kahn's in-degree BFS topological sort. O(V+E).",
  },
];

export function ComparisonSection() {
  const [activeTriggerIdx, setActiveTriggerIdx] = useState(0);

  return (
    <section className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <ScrollReveal direction="up" delay={0.08}>
        <div className="max-w-2xl mb-12 space-y-2.5">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
            Stop grinding randomly.
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg">
            Train pattern recognition, not isolated solutions.
          </p>
        </div>
      </ScrollReveal>

      {/* Hairline-ruled comparison matrix (no nested cards) */}
      <ScrollReveal direction="up" delay={0.14}>
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="hidden md:grid grid-cols-12 px-6 py-3.5 text-xs font-mono font-semibold text-muted-foreground bg-surface-sunken/70 border-b border-border">
            <div className="col-span-3">Area</div>
            <div className="col-span-4">Random grind</div>
            <div className="col-span-5 text-emerald-600 dark:text-emerald-400">With BigO</div>
          </div>

          <div className="divide-y divide-border/70">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.topic}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-5 sm:px-6 py-5 items-baseline"
              >
                <div className="md:col-span-3 text-sm font-semibold text-foreground">
                  {row.topic}
                </div>
                <div className="md:col-span-4 flex items-start gap-2 text-sm text-muted-foreground">
                  <X className="size-4 text-rose-500/80 shrink-0 mt-0.5" />
                  <span>{row.before}</span>
                </div>
                <div className="md:col-span-5 flex items-start gap-2 text-sm text-foreground font-medium">
                  <Check size={16} animateOnView className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{row.after}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ScrollReveal>

      {/* Compact pattern trigger switcher */}
      <ScrollReveal direction="up" delay={0.2}>
        <div className="mt-8 rounded-2xl border border-border bg-surface-sunken/50 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/70">
            <h3 className="text-base font-semibold text-foreground">
              See the trigger on real prompts
            </h3>
            <div className="flex items-center gap-1 p-1 rounded-full bg-card border border-border self-start sm:self-auto">
              {INTUITION_TRIGGERS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTriggerIdx(idx)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap',
                    activeTriggerIdx === idx
                      ? 'bg-emerald-500 text-black'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  #{idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <p className="md:col-span-5 text-sm sm:text-base font-semibold text-foreground">
              &ldquo;{INTUITION_TRIGGERS[activeTriggerIdx].problem}&rdquo;
            </p>
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 md:pl-6 md:border-l border-border/70">
              <div className="text-xs sm:text-sm text-muted-foreground">
                <span className="block text-[11px] font-mono text-rose-500/90 mb-1">Without</span>
                {INTUITION_TRIGGERS[activeTriggerIdx].traditional}
              </div>
              <div className="text-xs sm:text-sm text-foreground font-medium">
                <span className="block text-[11px] font-mono text-emerald-600 dark:text-emerald-400 mb-1">Pattern</span>
                {INTUITION_TRIGGERS[activeTriggerIdx].bigo}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-border/60 flex justify-end">
            <Link
              href="/dsa"
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <span>Start free</span>
              <ArrowRight size={14} animateOnHover />
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
