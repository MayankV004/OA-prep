'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ArrowUpRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { cn } from '@/lib/utils';
import { adminQueries } from '@/lib/queries/admin';

interface SubmissionItem {
  _id: string;
  userId?: {
    _id: string;
    name: string;
    email: string;
    image?: string;
  };
  assessmentId?: {
    _id: string;
    title: string;
    company: string;
    difficulty: string;
    slug: string;
  };
  status: string;
  startedAt: string;
  submittedAt?: string;
  totalScore: number;
  maxScore: number;
  passed: boolean;
  cheatingRiskPercentage: number;
  integrityVerdict: 'clean' | 'suspicious' | 'flagged';
  multipleFacesCount: number;
  faceAbsenceCount: number;
  prohibitedObjectCount: number;
  voiceInterruptionCount: number;
  tabSwitchCount: number;
  gazeDivertedCount: number;
  createdAt: string;
}

function relative(value?: string) {
  if (!value) return '—';
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return '—';
  }
}

export default function AdminProctoringPage() {
  const [search, setSearch] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<string>('all');

  const { data, isLoading, error, refetch, isRefetching } = useQuery(
    adminQueries.proctoring<{
      data: SubmissionItem[];
      stats: {
        total: number;
        flaggedCount: number;
        suspiciousCount: number;
        cleanCount: number;
      };
    }>({ verdict: verdictFilter, search })
  );

  const submissions = data?.data || [];
  const stats = data?.stats || {
    total: 0,
    flaggedCount: 0,
    suspiciousCount: 0,
    cleanCount: 0,
  };

  const columns: Column<SubmissionItem>[] = [
    {
      id: 'candidate',
      header: 'Candidate',
      primary: true,
      sortValue: (row) => row.userId?.name || row.userId?.email || '',
      cell: (row) => (
        <div className="min-w-0">
          <div className="font-semibold text-foreground text-xs truncate">
            {row.userId?.name || 'Anonymous Candidate'}
          </div>
          <div className="font-mono text-[11px] text-muted-foreground truncate">
            {row.userId?.email || 'No email'}
          </div>
        </div>
      ),
    },
    {
      id: 'assessment',
      header: 'Assessment',
      sortValue: (row) => row.assessmentId?.title || '',
      cell: (row) => (
        <div className="min-w-0">
          <div className="font-medium text-foreground text-xs truncate">
            {row.assessmentId?.title || 'Custom OA'}
          </div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            {row.assessmentId?.company || 'General'} · {row.assessmentId?.difficulty || 'Medium'}
          </div>
        </div>
      ),
    },
    {
      id: 'risk',
      header: 'Risk',
      sortValue: (row) => row.cheatingRiskPercentage,
      cell: (row) => {
        const pct = row.cheatingRiskPercentage;
        return (
          <div className="space-y-1 min-w-[96px]">
            <div className="flex items-baseline justify-between gap-2 font-mono text-xs">
              <span
                className={cn(
                  'font-bold tabular-nums',
                  pct >= 65
                    ? 'text-rose-500'
                    : pct >= 35
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                )}
              >
                {pct}%
              </span>
              <span className="text-[10px] uppercase text-muted-foreground">
                {row.integrityVerdict}
              </span>
            </div>
            <div className="h-[3px] w-full rounded-full bg-surface-sunken overflow-hidden">
              <div
                style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                className={cn(
                  'h-full rounded-full',
                  pct >= 65 ? 'bg-rose-500' : pct >= 35 ? 'bg-amber-500' : 'bg-emerald-500'
                )}
              />
            </div>
          </div>
        );
      },
    },
    {
      id: 'infractions',
      header: 'Triggers',
      hideBelow: 'lg',
      cell: (row) => {
        const triggers: string[] = [];
        if (row.multipleFacesCount > 0) triggers.push(`${row.multipleFacesCount} multi-face`);
        if (row.prohibitedObjectCount > 0) triggers.push(`${row.prohibitedObjectCount} object`);
        if (row.tabSwitchCount > 0) triggers.push(`${row.tabSwitchCount} tab-blur`);
        if (row.faceAbsenceCount > 0) triggers.push(`${row.faceAbsenceCount} no-face`);

        if (triggers.length === 0) {
          return <span className="text-[11px] font-mono text-muted-foreground">Clean</span>;
        }

        return (
          <span className="font-mono text-[11px] text-foreground/80">
            {triggers.slice(0, 2).join(' · ')}
            {triggers.length > 2 ? ` +${triggers.length - 2}` : ''}
          </span>
        );
      },
    },
    {
      id: 'score',
      header: 'Score',
      hideBelow: 'md',
      sortValue: (row) => row.totalScore,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">
          <strong className="text-foreground">{row.totalScore}</strong>
          <span className="text-muted-foreground">/{row.maxScore || 100}</span>
          <span
            className={cn(
              'ml-1.5 text-[10px] uppercase',
              row.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
            )}
          >
            {row.passed ? 'Pass' : 'Fail'}
          </span>
        </span>
      ),
    },
    {
      id: 'date',
      header: 'Attempted',
      hideBelow: 'md',
      sortValue: (row) => row.createdAt,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
          {relative(row.submittedAt || row.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Proctoring Incident Desk
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Server-side searchable audit queue for biometric alerts, integrity verdicts, and dispute review.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isRefetching}
          className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className={cn('size-3.5', isRefetching && 'animate-spin')} />
          <span>Refresh</span>
        </button>
      </header>

      {/* Hairline KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-lg overflow-hidden">
        {[
          { label: 'Monitored', value: stats.total, tone: 'text-foreground' },
          {
            label: 'Flagged',
            value: stats.flaggedCount,
            tone: stats.flaggedCount > 0 ? 'text-rose-500' : 'text-foreground',
          },
          {
            label: 'Suspicious',
            value: stats.suspiciousCount,
            tone: stats.suspiciousCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground',
          },
          { label: 'Clean', value: stats.cleanCount, tone: 'text-emerald-600 dark:text-emerald-400' },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-card p-5 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              {kpi.label}
            </span>
            <span className={cn('font-mono text-2xl font-bold tabular-nums', kpi.tone)}>
              {kpi.value}
            </span>
          </div>
        ))}
      </section>

      <DataTable
        data={submissions}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search candidate, email, OA, or company…"
        emptyTitle="No proctoring incidents"
        emptyDescription="Assessment submissions with biometric telemetry appear here."
        emptyIcon={ShieldCheck}
        exportable
        exportFilename="proctoring-incidents"
        filters={
          <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-xs font-mono">
            {['all', 'flagged', 'suspicious', 'clean'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVerdictFilter(v)}
                className={cn(
                  'px-2.5 py-1.5 capitalize transition-colors cursor-pointer',
                  verdictFilter === v
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {v}
              </button>
            ))}
          </div>
        }
        rowActions={(row) => (
          <Link
            href={`/admin/proctoring/${row._id}`}
            className="inline-flex items-center gap-1 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <span>Audit</span>
            <ArrowUpRight className="size-3" />
          </Link>
        )}
        pageSize={15}
      />
    </div>
  );
}
