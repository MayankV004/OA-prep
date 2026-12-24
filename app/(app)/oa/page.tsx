'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Lock, Search, X } from 'lucide-react';

import { PaywallModal } from '@/components/pricing/PaywallModal';
import { ProBadge } from '@/components/pricing/ProBadge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { STALE_TIMES } from '@/lib/query-keys';
import { oaQueries } from '@/lib/queries/oa';

interface ProblemSummary {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  score: number;
  patternTag: string;
}

interface AssessmentItem {
  id: string;
  title: string;
  slug: string;
  company: string;
  role: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  isProOnly: boolean;
  isLocked: boolean;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  problemCount: number;
  problemSummaries: ProblemSummary[];
  pastSubmission: {
    submissionId: string;
    totalScore: number;
    maxScore: number;
    passed: boolean;
    percentile: number;
    cheatingRiskPercentage: number;
    submittedAt: string;
  } | null;
}

interface OACatalogResponse {
  success: boolean;
  assessments: AssessmentItem[];
  isPro: boolean;
}

function getCompanyDot(company: string): string {
  const c = company.toLowerCase();
  if (c.includes('google')) return 'bg-sky-500';
  if (c.includes('amazon')) return 'bg-amber-500';
  if (c.includes('microsoft')) return 'bg-cyan-500';
  if (c.includes('uber')) return 'bg-violet-500';
  if (c.includes('meta')) return 'bg-blue-500';
  return 'bg-emerald-500';
}

function ProgressRing({
  pct,
  size = 44,
  stroke = 3,
}: {
  pct: number;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`${pct}% pass rate`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-emerald-500/15 dark:stroke-emerald-500/20"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="stroke-emerald-500 transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
        {pct}%
      </span>
    </span>
  );
}

export default function OACatalogPage() {
  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [paywallOpen, setPaywallOpen] = useState(false);

  const { data, isLoading } = useQuery({
    ...oaQueries.assessments<OACatalogResponse>(),
    staleTime: STALE_TIMES.shared,
    placeholderData: (prev) => prev,
  });

  const assessments = useMemo(() => data?.assessments || [], [data]);
  const isPro = Boolean(data?.isPro);

  const companiesWithCounts = useMemo(() => {
    const counts: Record<string, number> = { all: assessments.length };
    assessments.forEach((a) => {
      counts[a.company] = (counts[a.company] || 0) + 1;
    });

    const uniqueCompanies = Array.from(new Set(assessments.map((a) => a.company)));
    return [
      { name: 'all', count: assessments.length },
      ...uniqueCompanies.map((c) => ({ name: c, count: counts[c] || 0 })),
    ];
  }, [assessments]);

  const filteredAssessments = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return assessments.filter((a) => {
      const matchesCompany =
        selectedCompany === 'all' ||
        (selectedCompany === 'Free Demo'
          ? !a.isProOnly
          : a.company.toLowerCase() === selectedCompany.toLowerCase());

      const matchesSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.company.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.problemSummaries.some((p) => p.patternTag.toLowerCase().includes(q));

      return matchesCompany && matchesSearch;
    });
  }, [assessments, selectedCompany, searchQuery]);

  const completedAttempts = useMemo(
    () => assessments.filter((a) => a.pastSubmission !== null),
    [assessments]
  );

  const avgScore = useMemo(() => {
    if (completedAttempts.length === 0) return 0;
    const sum = completedAttempts.reduce(
      (acc, curr) => acc + (curr.pastSubmission?.totalScore || 0),
      0
    );
    return Math.round(sum / completedAttempts.length);
  }, [completedAttempts]);

  const passRate = useMemo(() => {
    if (completedAttempts.length === 0) return 0;
    const passed = completedAttempts.filter((a) => a.pastSubmission?.passed).length;
    return Math.round((passed / completedAttempts.length) * 100);
  }, [completedAttempts]);

  return (
    <div className="w-full pb-20 space-y-8">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>Timed 90–120m</span>
            </span>
            <span className="text-border">·</span>
            <span>Proctored environment</span>
            <span className="text-border">·</span>
            <span>Real hiring cutoffs</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
              Online assessments.
            </h1>
            {isPro && <ProBadge />}
          </div>

          <p className="text-sm sm:text-base text-muted-foreground max-w-[58ch] leading-relaxed">
            Simulate timed company assessments with camera telemetry, paste lockdown, and post-test forensic scorecards.
          </p>
        </div>

        {/* Right: candidate readiness ledger */}
        <div className="lg:col-span-5 lg:border-l lg:border-border/70 lg:pl-8">
          {completedAttempts.length > 0 ? (
            <div className="flex items-center gap-6">
              <ProgressRing pct={passRate} size={48} stroke={3} />
              <div className="grid grid-cols-3 gap-5 sm:gap-7 font-mono flex-1">
                <div>
                  <span className="block text-[10px] text-muted-foreground">Attempted</span>
                  <span className="font-display text-2xl font-bold text-foreground tabular-nums">
                    {completedAttempts.length}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-muted-foreground">Avg score</span>
                  <span className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {avgScore}%
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-muted-foreground">Pass rate</span>
                  <span className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {passRate}%
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                Readiness benchmark
              </span>
              <p className="text-sm font-semibold text-foreground">
                No mock assessments attempted yet
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Start any unlocked track below to benchmark your speed against real company cutoffs.
              </p>
            </div>
          )}
        </div>
      </header>

      {/* ── Search & company filters ────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {companiesWithCounts.map(({ name, count }) => {
            const active = selectedCompany === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedCompany(name)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono whitespace-nowrap transition-colors border cursor-pointer capitalize',
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
                )}
              >
                <span>{name === 'all' ? 'All' : name}</span>
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search company, role, pattern..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-8 text-xs bg-surface-sunken/40 border border-border rounded-md focus:outline-none focus:border-emerald-500/60 placeholder:text-muted-foreground/70"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Full-width catalog grid ─────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl w-full" />
          ))}
        </div>
      ) : filteredAssessments.length === 0 ? (
        <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No matching assessments</p>
            <p className="text-xs text-muted-foreground">
              Try clearing your search or switching to another company filter.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedCompany('all');
              setSearchQuery('');
            }}
            className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredAssessments.map((assessment) => {
            const hasAttempted = Boolean(assessment.pastSubmission);
            const hasPassed = Boolean(assessment.pastSubmission?.passed);
            const scorePct = assessment.pastSubmission?.totalScore ?? 0;

            return (
              <article
                key={assessment.id}
                className={cn(
                  'group relative flex flex-col justify-between p-5 rounded-xl border bg-card transition-colors overflow-hidden',
                  hasPassed
                    ? 'border-emerald-500/40'
                    : 'border-border hover:border-emerald-500/45'
                )}
              >
                <div className="space-y-4">
                  {/* Top meta line */}
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="inline-flex items-center gap-2 text-muted-foreground min-w-0 truncate">
                      <span className={cn('size-1.5 rounded-full shrink-0', getCompanyDot(assessment.company))} />
                      <span className="text-foreground font-semibold">{assessment.company}</span>
                      <span className="text-border">·</span>
                      <span className="truncate">{assessment.role}</span>
                    </span>

                    {assessment.isLocked ? (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 shrink-0 font-semibold">
                        <Lock className="size-3" />
                        <span>Pro</span>
                      </span>
                    ) : !assessment.isProOnly ? (
                      <span className="text-emerald-600 dark:text-emerald-400 shrink-0 font-semibold">
                        Free
                      </span>
                    ) : (
                      <span className="text-muted-foreground shrink-0">Pro</span>
                    )}
                  </div>

                  {/* Title & description */}
                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg font-bold tracking-tight text-foreground leading-snug">
                      {assessment.title}
                    </h2>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {assessment.description}
                    </p>
                  </div>

                  {/* Specs line */}
                  <div className="pt-3 border-t border-border/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-muted-foreground tabular-nums">
                    <span>{assessment.durationMinutes}m</span>
                    <span className="text-border">·</span>
                    <span>{assessment.problemCount} Qs</span>
                    <span className="text-border">·</span>
                    <span>Cutoff {assessment.passingScore}%</span>
                  </div>

                  {/* Pattern tags */}
                  {assessment.problemSummaries.length > 0 && (
                    <p className="text-[11px] font-mono text-muted-foreground/80 line-clamp-1">
                      {assessment.problemSummaries.map((p) => p.patternTag).join(' · ')}
                    </p>
                  )}
                </div>

                {/* Footer */}
                <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                  {hasAttempted ? (
                    <span
                      className={cn(
                        'text-xs font-mono font-semibold tabular-nums',
                        hasPassed
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      )}
                    >
                      {hasPassed ? `Passed · ${scorePct}%` : `Score · ${scorePct}%`}
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-muted-foreground">Unattempted</span>
                  )}

                  {assessment.isLocked ? (
                    <button
                      type="button"
                      onClick={() => setPaywallOpen(true)}
                      className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Lock className="size-3" />
                      <span>Unlock</span>
                    </button>
                  ) : (
                    <Link
                      href={`/oa/${assessment.slug}`}
                      className={cn(
                        'inline-flex items-center gap-1 h-8 px-3.5 rounded-full text-xs font-semibold transition-colors',
                        hasAttempted
                          ? 'border border-border text-foreground hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400'
                          : 'bg-emerald-500 text-black hover:bg-emerald-400'
                      )}
                    >
                      <span>{hasAttempted ? 'Review' : 'Start'}</span>
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  )}
                </div>

                {/* Bottom 3px emerald score bar for attempted assessments */}
                {hasAttempted && (
                  <div className="absolute inset-x-0 bottom-0 h-[3px] bg-emerald-500/10">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, scorePct))}%` }}
                      className={cn(
                        'h-full transition-all duration-500',
                        hasPassed ? 'bg-emerald-500' : 'bg-amber-500'
                      )}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <PaywallModal open={paywallOpen} onOpenChange={setPaywallOpen} />
    </div>
  );
}
