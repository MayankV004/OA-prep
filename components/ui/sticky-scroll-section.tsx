'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, useInView, AnimatePresence } from 'motion/react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StickyScrollItem {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  linkText: string;
  linkUrl: string;
  icon: React.ElementType;
  badge?: string;
  metric?: string;
}

interface StickyScrollSectionProps {
  items: StickyScrollItem[];
}

export function StickyScrollSection({ items }: StickyScrollSectionProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const handleItemInView = useCallback((idx: number) => {
    setActiveIdx(idx);
  }, []);

  const progressPct = ((activeIdx + 1) / Math.max(items.length, 1)) * 100;

  return (
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* LEFT COLUMN: Big Sticky Numbered Scroll Rail */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 z-20 self-start">
          <div className="space-y-6">
            {/* Compact progress track */}
            <div className="hidden lg:flex items-center gap-3 text-xs font-mono text-muted-foreground">
              <span className="tabular-nums text-foreground font-semibold">
                {items[activeIdx]?.number}
              </span>
              <div className="relative h-px flex-1 max-w-[140px] bg-border overflow-hidden">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-emerald-500"
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <span className="tabular-nums">0{items.length}</span>
            </div>

            {/* Big Number Stack */}
            <div className="flex flex-row lg:flex-col gap-3 lg:gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 scrollbar-none">
              {items.map((item, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(`sticky-item-${idx}`);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={cn(
                      'group relative flex items-center gap-4 lg:gap-5 px-3 py-2.5 lg:py-3.5 text-left transition-all duration-300 cursor-pointer shrink-0 border-0 bg-transparent rounded-xl',
                      isActive ? 'opacity-100' : 'opacity-35 hover:opacity-75'
                    )}
                  >
                    <span
                      className={cn(
                        'text-3xl sm:text-4xl lg:text-6xl font-bold font-mono tracking-tighter tabular-nums leading-none transition-colors duration-300',
                        isActive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-muted-foreground/70'
                      )}
                    >
                      {item.number}
                    </span>

                    <div className="space-y-1">
                      <div
                        className={cn(
                          'text-sm sm:text-base lg:text-xl font-bold tracking-tight whitespace-nowrap lg:whitespace-normal transition-colors',
                          isActive ? 'text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        {item.title}
                      </div>
                      {isActive && (
                        <motion.div
                          layoutId="pillar-active-rule"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="h-0.5 w-10 lg:w-14 bg-emerald-500 rounded-full"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Module Readout */}
            <div className="hidden lg:block pt-5 border-t border-border/70 max-w-sm min-h-[84px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIdx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-1.5"
                >
                  <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    {items[activeIdx].metric}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {items[activeIdx].subtitle}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Architectural Blueprint Sheets */}
        <div className="lg:col-span-7 space-y-10 lg:space-y-24 py-2">
          {items.map((item, idx) => (
            <StickyItemCard
              key={item.id}
              item={item}
              index={idx}
              onInView={handleItemInView}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function StickyItemCard({
  item,
  index,
  onInView,
}: {
  item: StickyScrollItem;
  index: number;
  onInView: (index: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { margin: '-35% 0px -35% 0px' });
  const Icon = item.icon;

  useEffect(() => {
    if (isInView) {
      onInView(index);
    }
  }, [isInView, onInView, index]);

  return (
    <div id={`sticky-item-${index}`} ref={ref} className="scroll-mt-32">
      <motion.article
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="group relative overflow-hidden bg-card border border-border rounded-2xl transition-colors duration-300 hover:border-emerald-500/40"
      >
        {/* Crisp top blueprint bar with notch */}
        <div className="flex items-center justify-between px-6 sm:px-8 py-3 border-b border-border/70 bg-surface-sunken/50">
          <div className="flex items-center gap-2.5 text-xs font-mono text-muted-foreground">
            <span className="inline-block w-3 h-0.5 bg-emerald-500" />
            <span className="font-semibold text-foreground tabular-nums">
              PILLAR {item.number}
            </span>
          </div>
          {item.metric && (
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
              {item.metric}
            </span>
          )}
        </div>

        {/* Body with subtle oversized watermark index */}
        <div className="relative p-6 sm:p-8 lg:p-10">
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-4 right-5 text-[110px] sm:text-[140px] font-mono font-bold leading-none tracking-tighter text-foreground/[0.035] dark:text-foreground/[0.04]"
          >
            {item.number}
          </span>

          <div className="relative z-10 space-y-8">
            <div className="space-y-3 max-w-lg">
              <div className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Icon className="size-4" />
                <span className="text-xs font-mono font-medium">
                  {item.subtitle}
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                {item.title}
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Numbered specification ledger (replaces generic check-pill boxes) */}
            <ol className="border-t border-border/70 divide-y divide-border/50">
              {item.highlights.map((highlight, hIdx) => (
                <li
                  key={highlight}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="text-[11px] font-mono text-muted-foreground/80 tabular-nums">
                      {item.number}.{hIdx + 1}
                    </span>
                    <span className="font-medium text-foreground">{highlight}</span>
                  </div>
                  <span className="hidden sm:inline-block w-8 h-px bg-border group-hover:bg-emerald-500/40 transition-colors" />
                </li>
              ))}
            </ol>

            {/* Footer action row */}
            <div className="flex items-center justify-between pt-2">
              <Link
                href={item.linkUrl}
                className="group/link inline-flex items-center gap-2 text-sm font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                <span className="border-b border-emerald-500/50 pb-0.5 group-hover/link:border-emerald-500">
                  {item.linkText}
                </span>
                <ArrowUpRight className="size-4 text-emerald-600 dark:text-emerald-400 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </motion.article>
    </div>
  );
}
