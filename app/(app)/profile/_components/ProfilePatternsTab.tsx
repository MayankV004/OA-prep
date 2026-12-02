'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, type Variants } from 'motion/react';
import { ArrowRight, Check, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PatternProgressItem } from '../_types';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
};

function CircularMasteryRing({ pct, isMastered }: { pct: number; isMastered: boolean }) {
  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div
      className={cn(
        'size-11 sm:size-12 rounded-2xl flex items-center justify-center shadow-xs transition-all duration-300 group-hover:scale-105 shrink-0 relative',
        'bg-surface-sunken dark:bg-white/[0.04]',
        isMastered ? 'group-hover:bg-emerald-500/[0.08]' : 'group-hover:bg-primary/[0.08]'
      )}
      title={`${pct}% mastered`}
    >
      <svg className="size-8 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r={radius}
          className="stroke-foreground/10 dark:stroke-white/10 fill-none"
          strokeWidth="2.75"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          className={cn(
            'fill-none transition-all duration-500 ease-out',
            isMastered ? 'stroke-emerald-500' : 'stroke-primary'
          )}
          strokeWidth="2.75"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {isMastered ? (
          <Check className="size-3.5 text-emerald-500 stroke-[3]" />
        ) : (
          <span className="text-[10px] font-mono font-bold text-foreground/90">{pct}%</span>
        )}
      </div>
    </div>
  );
}

export function ProfilePatternsTab({ patterns }: { patterns: PatternProgressItem[] }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'in-progress' | 'mastered' | 'unstarted'
  >('all');

  const filteredPatterns = useMemo(() => {
    return patterns.filter((pat) => {
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q || pat.title.toLowerCase().includes(q) || pat.slug.toLowerCase().includes(q);
      if (!matchesSearch) return false;

      const isMastered = pat.total > 0 && pat.completed === pat.total;
      const isInProgress = pat.completed > 0 && pat.completed < pat.total;
      const isUnstarted = !pat.completed || pat.completed === 0;

      if (statusFilter === 'mastered' && !isMastered) return false;
      if (statusFilter === 'in-progress' && !isInProgress) return false;
      if (statusFilter === 'unstarted' && !isUnstarted) return false;

      return true;
    });
  }, [patterns, search, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-card dark:bg-card/50 shadow-e1">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search pattern blueprints by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-8 text-xs font-medium bg-surface-sunken dark:bg-white/[0.04] rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/60"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
            >
              <X className="size-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto p-1 rounded-xl bg-surface-sunken dark:bg-white/[0.04] shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'in-progress', label: 'In Progress' },
              { id: 'mastered', label: 'Mastered' },
              { id: 'unstarted', label: 'Unstarted' },
            ] as const
          ).map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
                  isActive
                    ? 'bg-card text-foreground font-bold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2"
      >
        {filteredPatterns.map((pat) => {
          const isMastered = pat.total > 0 && pat.completed === pat.total;
          const isInProgress = pat.completed > 0 && pat.completed < pat.total;

          return (
            <motion.div key={pat.slug} variants={itemVariants}>
              <Link href={`/dsa/${pat.slug}`} className="group block h-full">
                <div
                  className={cn(
                    'h-full flex flex-col justify-between p-5 sm:p-6 rounded-2xl sm:rounded-3xl transition-all duration-300 relative',
                    'bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2 hover:-translate-y-0.5'
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={cn(
                          'px-3 py-1 rounded-full text-xs font-semibold',
                          isMastered
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : isInProgress
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-surface-sunken dark:bg-white/[0.06] text-muted-foreground'
                        )}
                      >
                        {isMastered ? 'Mastered' : isInProgress ? 'In Progress' : 'Roadmap'}
                      </span>

                      <CircularMasteryRing pct={pat.pct} isMastered={isMastered} />
                    </div>

                    <div>
                      <h3 className="font-display text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                        {pat.title}
                      </h3>
                      <p className="text-xs text-muted-foreground font-mono mt-1">
                        {pat.completed} of {pat.total} problems solved
                      </p>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-surface-sunken dark:bg-white/[0.06] overflow-hidden">
                      <div
                        style={{ width: `${pat.pct}%` }}
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          isMastered ? 'bg-emerald-500' : 'bg-primary'
                        )}
                      />
                    </div>
                  </div>

                  <div className="pt-3.5 mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-mono font-medium text-muted-foreground">
                      {pat.pct}% complete
                    </span>

                    <div className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary-hover active:scale-95 transition-all shadow-xs flex items-center gap-1.5 shrink-0">
                      <span>{isMastered ? 'Review' : isInProgress ? 'Continue' : 'Practice'}</span>
                      <ArrowRight className="size-3 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>

      {filteredPatterns.length === 0 && (
        <div className="text-center py-12 rounded-2xl bg-card/60 shadow-e1">
          <p className="text-xs text-muted-foreground font-mono">
            No algorithmic patterns matched your filter criteria.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
            }}
            className="mt-2 text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
