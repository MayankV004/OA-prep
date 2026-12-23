'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const COMPLEXITY_TICKS = [
  {
    notation: 'O(1)',
    label: 'Constant',
    patterns: 'Hash Lookup · Bitmask Tricks',
    href: '/dsa',
  },
  {
    notation: 'O(log N)',
    label: 'Logarithmic',
    patterns: 'Binary Search on Answer',
    href: '/dsa',
  },
  {
    notation: 'O(N)',
    label: 'Linear',
    patterns: 'Sliding Window · Two Pointers · Monotonic Stack',
    href: '/dsa',
  },
  {
    notation: 'O(N log N)',
    label: 'Linearithmic',
    patterns: 'Merge Intervals · Heaps · Greedy Sort',
    href: '/dsa',
  },
  {
    notation: 'O(V + E)',
    label: 'Graph',
    patterns: 'BFS / DFS · Topological Sort',
    href: '/dsa',
  },
  {
    notation: 'O(N²)',
    label: 'Quadratic',
    patterns: '2D Dynamic Programming · Grid Paths',
    href: '/dsa',
  },
] as const;

export function HeroExecutive() {
  const [activeIdx, setActiveIdx] = useState(2); // default: O(N)
  const reduceMotion = useReducedMotion();
  const active = COMPLEXITY_TICKS[activeIdx];

  return (
    <section className="relative w-full flex flex-col bg-background pt-20 sm:pt-24 overflow-hidden">
      {/* Vertically balanced editorial block */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-14 sm:pb-20 space-y-6 sm:space-y-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex items-center justify-between text-xs font-mono text-muted-foreground"
        >
          <span>19 patterns · 172 variations · 6 company OAs</span>
          <span className="hidden sm:inline tabular-nums">2026 placement edition</span>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          {/* Monumental display headline (locked to 2 crisp lines on desktop) */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-8"
          >
            <h1 className="text-[2.5rem] sm:text-6xl lg:text-[4.25rem] xl:text-[4.9rem] font-display font-bold tracking-[-0.045em] leading-[1.04] text-foreground">
              Crack tier-1 online
              <br />
              assessments{' '}
              <span className="text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                by pattern.
              </span>
            </h1>
          </motion.div>

          {/* Right baseline action stack */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-4 space-y-5 lg:pb-2"
          >
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-[34ch]">
              Reusable templates, timed mocks, and CS core notes in one calm workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/dsa">
                <button
                  type="button"
                  className="group inline-flex items-center gap-2 whitespace-nowrap h-11 px-6 rounded-full font-semibold text-sm text-black bg-emerald-500 hover:bg-emerald-400 transition-colors active:scale-[0.98] cursor-pointer"
                >
                  <span>Start free</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </Link>

              <Link
                href="/oa"
                className="group inline-flex items-center gap-1 whitespace-nowrap h-11 px-4 rounded-full font-semibold text-sm text-foreground border border-border hover:border-emerald-500/40 hover:bg-card transition-colors active:scale-[0.98]"
              >
                <span>Try mock OA</span>
                <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom architectural complexity ruler */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="w-full border-t border-border bg-background"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Active complexity readout */}
          <div className="min-h-[3.25rem] flex items-center justify-between gap-4 py-3 border-b border-border/50 text-xs font-mono">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.notation}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0"
              >
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {active.notation}
                </span>
                <span className="text-muted-foreground/50">/</span>
                <span className="text-foreground font-medium truncate">
                  {active.patterns}
                </span>
              </motion.div>
            </AnimatePresence>

            <Link
              href={active.href}
              className="hidden sm:inline-flex items-center gap-1 shrink-0 text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <span>Browse</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {/* Graduated hairline ruler scale */}
          <div
            role="tablist"
            aria-label="Time complexity patterns"
            className="grid grid-cols-3 sm:grid-cols-6 gap-0"
          >
            {COMPLEXITY_TICKS.map((tick, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={tick.notation}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  className="group relative flex flex-col items-start pt-4 pb-5 pr-3 text-left cursor-pointer outline-none"
                >
                  {/* Active sliding top notch */}
                  {isActive && (
                    <motion.span
                      layoutId="complexity-ruler-notch"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      className="absolute top-0 left-0 right-0 h-[2px] bg-emerald-500"
                    />
                  )}

                  {/* Major vertical tick + subtle minor sub-ticks */}
                  <div className="absolute top-0 left-0 right-0 flex items-start justify-between pr-6 pointer-events-none">
                    <span
                      className={cn(
                        'block w-px transition-all duration-200',
                        isActive
                          ? 'h-3.5 bg-emerald-500'
                          : 'h-2.5 bg-border group-hover:bg-foreground/40'
                      )}
                    />
                    <span className="hidden md:block w-px h-1.5 bg-border/60" />
                    <span className="hidden md:block w-px h-1.5 bg-border/60" />
                    <span className="hidden md:block w-px h-1.5 bg-border/60" />
                  </div>

                  <span
                    className={cn(
                      'text-xs sm:text-sm font-mono font-semibold tabular-nums transition-colors',
                      isActive
                        ? 'text-foreground'
                        : 'text-muted-foreground group-hover:text-foreground'
                    )}
                  >
                    {tick.notation}
                  </span>
                  <span
                    className={cn(
                      'text-[11px] font-sans mt-0.5 transition-colors',
                      isActive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-muted-foreground/70'
                    )}
                  >
                    {tick.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
