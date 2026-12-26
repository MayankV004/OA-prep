'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  FileDown,
  Loader2,
  RotateCcw,
} from 'lucide-react';

import { MarkdownView } from '@/components/markdown/View';
import { cn } from '@/lib/utils';
import { oaQueries } from '@/lib/queries/oa';

interface TelemetryTimelineEvent {
  timestamp: string | Date;
  type: string;
  details?: string;
}

interface ReportProblemResult {
  problemId: string;
  code: string;
  language: string;
  passedTestCases: number;
  totalTestCases: number;
  score: number;
  status: string;
}

interface ReportPatternDiagnostic {
  patternTag: string;
  verdict: 'mastered' | 'needs_practice' | 'failed';
  recommendation: string;
}

interface AssessmentReport {
  totalScore: number;
  maxScore: number;
  passed: boolean;
  percentile: number;
  timeSpentSeconds: number;
  startedAt: string;
  submittedAt?: string;
  assessment?: {
    company?: string;
    role?: string;
    title?: string;
    passingScore?: number;
    problems?: Array<{ title?: string; patternTag?: string; score?: number }>;
  };
  integrity: {
    cheatingRiskPercentage: number;
    integrityVerdict: string;
    tabSwitchCount: number;
    timeAwaySeconds: number;
    faceAbsenceCount: number;
    multipleFacesCount: number;
    gazeDivertedCount: number;
    voiceInterruptionCount: number;
    pasteAttemptsBlocked: number;
    keystrokesCount: number;
    telemetryTimeline: TelemetryTimelineEvent[];
    activityAnalysisNarrative?: string;
  };
  problemResults: ReportProblemResult[];
  patternDiagnostic: ReportPatternDiagnostic[];
  cohort?: {
    totalAttempts: number;
    avgScorePct: number;
    passRatePct: number;
    medianTimeSeconds: number;
    userRank: number;
    percentileIsEstimated: boolean;
    scoreDistribution: Array<{ label: string; count: number }>;
    topEntries: Array<{
      rank: number;
      scorePct: number;
      timeSpentSeconds: number;
      passed: boolean;
      isYou: boolean;
    }>;
  };
}

export default function AssessmentReportPage({
  params,
}: {
  params: Promise<{ slug: string; submissionId: string }>;
}) {
  const { slug, submissionId } = use(params);
  const router = useRouter();

  const [expandedCodes, setExpandedCodes] = useState<Record<string, boolean>>({});
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const { data: reportData, isLoading: loading } = useQuery(
    oaQueries.submission<{ success: boolean; report?: AssessmentReport }>(submissionId)
  );
  const report = reportData?.success ? reportData.report : null;

  // Trap back navigation so returning from a report routes to /oa instead of re-entering the test
  useEffect(() => {
    window.history.pushState({ isReport: true }, '', window.location.href);
    const handlePopState = () => router.replace('/oa');
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [router]);

  const toggleProblemCode = (problemId: string) => {
    setExpandedCodes((prev) => ({ ...prev, [problemId]: !prev[problemId] }));
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 1800);
  };

  const handleDownloadPdf = () => {
    if (report?.problemResults) {
      const allExpanded: Record<string, boolean> = {};
      report.problemResults.forEach((p) => {
        allExpanded[p.problemId] = true;
      });
      setExpandedCodes(allExpanded);
    }
    setTimeout(() => window.print(), 200);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <Loader2 className="size-6 animate-spin text-emerald-500" aria-label="Loading report" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="w-full py-20 space-y-4">
        <h2 className="font-display text-2xl font-bold text-foreground">Report not found</h2>
        <Link
          href="/oa"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to OA catalog</span>
        </Link>
      </div>
    );
  }

  const { assessment, integrity, problemResults, patternDiagnostic } = report;
  const isPassed = report.passed;
  const cheatingRisk = integrity.cheatingRiskPercentage;
  const scorePct =
    report.maxScore > 0 ? Math.round((report.totalScore / report.maxScore) * 100) : 0;

  const formatTimeSpent = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  const formattedDate = new Date(report.submittedAt || report.startedAt).toLocaleDateString(
    'en-US',
    { month: 'short', day: 'numeric', year: 'numeric' }
  );

  const solvedCount = problemResults.filter((p) => p.status === 'accepted').length;

  return (
    <div className="w-full pb-24 space-y-10 overscroll-none">
      {/* Print-only header */}
      <div className="hidden print:block w-full p-8 border-b border-zinc-300 bg-white text-zinc-900">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl font-bold">BigO Assessment &amp; Proctoring Audit</div>
            <div className="text-xs text-zinc-600 font-mono">Verified Assessment Record</div>
          </div>
          <div className="text-right text-xs font-mono text-zinc-600 space-y-0.5">
            <div>Company: {assessment?.company}</div>
            <div>Role: {assessment?.role}</div>
            <div>Date: {formattedDate}</div>
            <div>Audit ID: {submissionId.slice(-8).toUpperCase()}</div>
          </div>
        </div>
      </div>

      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border space-y-5 no-print">
        <Link
          href="/oa"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Online assessments</span>
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono">
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {assessment?.company}
              </span>
              {assessment?.role && (
                <>
                  <span className="text-border">·</span>
                  <span className="text-muted-foreground">{assessment.role}</span>
                </>
              )}
              <span className="text-border">·</span>
              <span className="text-muted-foreground">{formattedDate}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.06] text-foreground">
              {assessment?.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              <FileDown className="size-3.5" />
              <span>Download PDF</span>
            </button>

            <Link
              href={`/oa/${slug}`}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors"
            >
              <RotateCcw className="size-3.5" />
              <span>Retake</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ── Score & benchmark ledger ────────────────────────────────── */}
      <section className="space-y-6 pb-10 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <span
              className={cn(
                'text-xs font-mono font-semibold',
                isPassed
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              )}
            >
              {isPassed ? 'Cleared hiring bar' : 'Below target cutoff'} · Cutoff {assessment?.passingScore}%
            </span>
            <p className="text-sm text-muted-foreground max-w-[60ch]">
              {isPassed
                ? `Your performance meets ${assessment?.company}'s screening threshold.`
                : `Review the pattern diagnostics below to close the gap before your live round.`}
            </p>
          </div>

          <div className="font-mono sm:text-right">
            <div className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] text-foreground tabular-nums leading-none">
              {report.totalScore}
              <span className="text-lg font-mono font-normal text-muted-foreground">
                {' '}
                / {report.maxScore}
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">Composite score</span>
          </div>
        </div>

        <div className="h-[3px] w-full rounded-full bg-emerald-500/15 overflow-hidden">
          <div
            style={{ width: `${Math.min(100, Math.max(0, scorePct))}%` }}
            className={cn(
              'h-full rounded-full transition-all duration-500',
              isPassed ? 'bg-emerald-500' : 'bg-amber-500'
            )}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border pt-2 font-mono">
          <div className="py-3 sm:py-0 sm:pr-6">
            <span className="block text-[10px] text-muted-foreground">
              Percentile{report.cohort?.percentileIsEstimated ? ' (est.)' : ''}
            </span>
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {report.percentile}th
            </span>
          </div>
          <div className="py-3 pl-5 sm:py-0 sm:px-6 border-l border-border sm:border-l-0">
            <span className="block text-[10px] text-muted-foreground">Time spent</span>
            <span className="text-xl font-bold text-foreground tabular-nums">
              {formatTimeSpent(report.timeSpentSeconds)}
            </span>
          </div>
          <div className="py-3 sm:py-0 sm:px-6">
            <span className="block text-[10px] text-muted-foreground">Cutoff</span>
            <span className="text-xl font-bold text-foreground tabular-nums">
              {assessment?.passingScore}%
            </span>
          </div>
          <div className="py-3 pl-5 sm:py-0 sm:pl-6 border-l border-border sm:border-l-0">
            <span className="block text-[10px] text-muted-foreground">Accepted</span>
            <span className="text-xl font-bold text-foreground tabular-nums">
              {solvedCount} / {problemResults.length}
            </span>
          </div>
        </div>
      </section>

      {/* ── Anonymized cohort benchmark ─────────────────────────────── */}
      {report.cohort && report.cohort.totalAttempts > 0 && (
        <section className="space-y-6 pb-10 border-b border-border">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                Cohort benchmark
              </span>
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Rank #{report.cohort.userRank}{' '}
                <span className="text-base font-mono font-normal text-muted-foreground">
                  of {report.cohort.totalAttempts} attempts
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono text-muted-foreground tabular-nums">
              <span>Avg {report.cohort.avgScorePct}%</span>
              <span className="text-border">·</span>
              <span>Pass rate {report.cohort.passRatePct}%</span>
              <span className="text-border">·</span>
              <span>Median {formatTimeSpent(report.cohort.medianTimeSeconds)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Score distribution
              </span>
              <div className="space-y-2.5">
                {(() => {
                  const maxCount = Math.max(1, ...report.cohort.scoreDistribution.map((b) => b.count));
                  return report.cohort.scoreDistribution.map((b) => (
                    <div key={b.label} className="grid grid-cols-12 items-center gap-3 font-mono text-xs">
                      <span className="col-span-3 text-muted-foreground">{b.label}</span>
                      <div className="col-span-7 h-2 rounded-full bg-surface-sunken overflow-hidden">
                        <div
                          style={{ width: `${Math.round((b.count / maxCount) * 100)}%` }}
                          className="h-full rounded-full bg-emerald-500/80"
                        />
                      </div>
                      <span className="col-span-2 text-right text-foreground tabular-nums">
                        {b.count}
                      </span>
                    </div>
                  ));
                })()}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Top anonymized attempts
              </span>
              <div className="border border-border rounded-lg divide-y divide-border/70 bg-card/50 font-mono text-xs">
                {report.cohort.topEntries.map((entry) => (
                  <div
                    key={entry.rank}
                    className={cn(
                      'px-4 py-2.5 flex items-center justify-between gap-3 tabular-nums',
                      entry.isYou && 'bg-emerald-500/10'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground w-6">#{entry.rank}</span>
                      <span className={cn('font-semibold', entry.isYou ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground')}>
                        {entry.isYou ? 'You' : 'Candidate'}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-muted-foreground">{formatTimeSpent(entry.timeSpentSeconds)}</span>
                      <span className={cn('font-bold w-10 text-right', entry.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground')}>
                        {entry.scorePct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Integrity audit ledger ──────────────────────────────────── */}
      <section className="space-y-6 pb-10 border-b border-border">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Proctoring telemetry
            </span>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Integrity risk assessment
            </h2>
          </div>

          <span
            className={cn(
              'font-mono text-xs font-semibold tabular-nums',
              cheatingRisk <= 15
                ? 'text-emerald-600 dark:text-emerald-400'
                : cheatingRisk < 45
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
            )}
          >
            {cheatingRisk}% risk · {integrity.integrityVerdict}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="h-[3px] w-full rounded-full bg-border overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                cheatingRisk <= 15
                  ? 'bg-emerald-500'
                  : cheatingRisk < 45
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
              )}
              style={{ width: `${Math.max(3, cheatingRisk)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
            <span>0% clean</span>
            <span>45% review threshold</span>
            <span>100% flagged</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y lg:divide-y-0 lg:divide-x divide-border border-t border-b border-border font-mono">
          {[
            {
              label: 'Tab switches',
              value: String(integrity.tabSwitchCount),
              sub: `${integrity.timeAwaySeconds}s away`,
              warn: integrity.tabSwitchCount > 0,
            },
            {
              label: 'Face presence',
              value:
                integrity.faceAbsenceCount === 0 && integrity.multipleFacesCount === 0
                  ? '1 verified'
                  : `${integrity.faceAbsenceCount}A / ${integrity.multipleFacesCount}M`,
              sub: integrity.faceAbsenceCount === 0 ? 'Single face' : 'Absence / multi',
              warn: integrity.faceAbsenceCount > 0 || integrity.multipleFacesCount > 0,
            },
            {
              label: 'Eye gaze',
              value: integrity.gazeDivertedCount === 0 ? 'Centered' : `${integrity.gazeDivertedCount} away`,
              sub: integrity.gazeDivertedCount === 0 ? 'Focused' : 'Off-screen',
              warn: integrity.gazeDivertedCount > 0,
            },
            {
              label: 'Voice audio',
              value:
                integrity.voiceInterruptionCount === 0
                  ? 'Silent'
                  : `${integrity.voiceInterruptionCount} spikes`,
              sub: integrity.voiceInterruptionCount === 0 ? 'Quiet room' : 'Voice detected',
              warn: integrity.voiceInterruptionCount > 0,
            },
            {
              label: 'Pastes',
              value:
                integrity.pasteAttemptsBlocked > 0
                  ? `${integrity.pasteAttemptsBlocked} blocked`
                  : '0 blocked',
              sub: integrity.pasteAttemptsBlocked > 0 ? 'Stopped' : 'Manual entry',
              warn: integrity.pasteAttemptsBlocked > 0,
            },
            {
              label: 'Keystrokes',
              value: String(integrity.keystrokesCount),
              sub: 'Recorded cadence',
              warn: false,
            },
          ].map((m) => (
            <div key={m.label} className="py-4 lg:px-5 first:lg:pl-0 last:lg:pr-0 space-y-1">
              <span className="block text-[10px] text-muted-foreground">{m.label}</span>
              <span
                className={cn(
                  'block text-base font-bold tabular-nums',
                  m.warn ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                )}
              >
                {m.value}
              </span>
              <span className="block text-[10px] text-muted-foreground/80">{m.sub}</span>
            </div>
          ))}
        </div>

        {integrity.telemetryTimeline?.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-mono text-muted-foreground">
              Audit event log ({integrity.telemetryTimeline.length})
            </span>
            <ul className="divide-y divide-border/50 border-t border-b border-border/50 max-h-48 overflow-y-auto font-mono text-xs">
              {integrity.telemetryTimeline.map((ev, idx) => (
                <li key={idx} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-foreground/90">{ev.details || ev.type}</span>
                  <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* ── AI forensic narrative ───────────────────────────────────── */}
      {integrity.activityAnalysisNarrative && (
        <section className="space-y-4 pb-10 border-b border-border">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Proctor intelligence
            </span>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Behavioral analysis
            </h2>
          </div>
          <MarkdownView
            content={integrity.activityAnalysisNarrative.replace(/^[•●]\s+/gm, '- ')}
            fontSize="compact"
          />
        </section>
      )}

      {/* ── Question breakdown ──────────────────────────────────────── */}
      <section className="space-y-4 pb-10 border-b border-border">
        <div className="space-y-1">
          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
            Solutions
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Problem evaluation ({problemResults.length})
          </h2>
        </div>

        <div className="divide-y divide-border border-t border-b border-border">
          {problemResults.map((result, idx) => {
            const isAccepted = result.status === 'accepted';
            const isExpanded = Boolean(expandedCodes[result.problemId]);

            return (
              <div key={result.problemId} className="py-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5 text-[11px] font-mono">
                      <span className="text-muted-foreground/70 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className={cn(
                          'font-semibold capitalize',
                          isAccepted
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        )}
                      >
                        {result.status.replace('_', ' ')}
                      </span>
                      {assessment?.problems?.[idx]?.patternTag && (
                        <>
                          <span className="text-border">·</span>
                          <span className="text-muted-foreground">
                            {assessment.problems[idx].patternTag}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {assessment?.problems?.[idx]?.title || `Problem ${idx + 1}`}
                    </h3>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-bold text-foreground">
                        {result.score} / {assessment?.problems?.[idx]?.score || 50} pts
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {result.passedTestCases}/{result.totalTestCases} testcases
                      </div>
                    </div>

                    {result.code && (
                      <button
                        type="button"
                        onClick={() => toggleProblemCode(result.problemId)}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-border text-xs font-mono text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer no-print"
                      >
                        <span>{isExpanded ? 'Hide code' : 'View code'}</span>
                        <ChevronDown
                          className={cn('size-3.5 transition-transform', isExpanded && 'rotate-180')}
                        />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && result.code && (
                  <div className="overflow-hidden rounded-xl border border-border bg-[#0a1410] text-zinc-100">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-emerald-500/15 bg-[#07100c] text-[11px] font-mono text-zinc-400 no-print">
                      <span>{result.language.toUpperCase()}</span>
                      <button
                        type="button"
                        onClick={() => copyCode(result.code, result.problemId)}
                        className="inline-flex items-center gap-1 hover:text-zinc-100 transition-colors cursor-pointer"
                      >
                        {copiedCodeId === result.problemId ? (
                          <>
                            <Check className="size-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 sm:p-5 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap">
                      <code>{result.code}</code>
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Pattern gap calibration ─────────────────────────────────── */}
      {patternDiagnostic.length > 0 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Next steps
            </span>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Pattern calibration
            </h2>
          </div>

          <ul className="divide-y divide-border border-t border-b border-border">
            {patternDiagnostic.map((diag, i) => (
              <li key={i} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 max-w-[68ch]">
                  <div className="flex items-center gap-2.5 text-xs font-mono">
                    <span className="font-semibold text-foreground">{diag.patternTag}</span>
                    <span
                      className={cn(
                        'font-semibold capitalize',
                        diag.verdict === 'mastered'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : diag.verdict === 'needs_practice'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                      )}
                    >
                      {diag.verdict.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {diag.recommendation}
                  </p>
                </div>

                <Link
                  href="/dsa"
                  className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors shrink-0 no-print"
                >
                  <span>Practice</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
