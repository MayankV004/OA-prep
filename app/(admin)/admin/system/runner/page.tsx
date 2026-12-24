'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, RefreshCw } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface RunnerTelemetryResponse {
  runner: {
    status: 'online' | 'offline';
    latencyMs: number;
    runtimesCount: number;
    url: string;
    error?: string;
  };
  database: {
    status: 'connected' | 'degraded';
    latencyMs: number;
  };
  redis: {
    configured: boolean;
    status: 'online' | 'disabled';
  };
  stats: {
    totalExecutions: number;
    acceptedCount: number;
    wrongAnswerCount: number;
    tleCount: number;
    languageDistribution: Array<{ language: string; count: number }>;
  };
}

const AUTOMATION_JOBS = [
  { name: 'Contest Sync', path: '/api/cron/contests-sync', schedule: 'Daily · external catalog' },
  { name: 'Contest Alerts', path: '/api/cron/contest-alerts', schedule: 'Scheduled · 24h / 2h / 30m emails' },
  { name: 'Revision Alerts', path: '/api/cron/revision-alerts', schedule: 'Daily · spaced repetition digest' },
  { name: 'User Contests Sync', path: '/api/cron/user-contests-sync', schedule: 'Periodic · linked handles refresh' },
  { name: 'Email Worker', path: '/api/workers/email', schedule: 'Queue · outbound transactional mail' },
];

export default function RunnerOperationsPage() {
  const queryClient = useQueryClient();
  const [selectedLanguage, setSelectedLanguage] = useState<'python' | 'cpp' | 'java'>('python');
  const [testCode, setTestCode] = useState(
    'import sys\nprint("BigO Runner Container Diagnostic OK")\nprint(f"Python: {sys.version.split()[0]}")'
  );
  const [benchmarkResult, setBenchmarkResult] = useState<{
    latencyMs: number;
    stdout: string;
    stderr: string;
    exitCode: number;
    success: boolean;
  } | null>(null);

  const { data, isLoading, isRefetching, refetch } = useQuery({
    ...adminQueries.runner<RunnerTelemetryResponse>(),
    refetchInterval: 15000,
  });

  const testExecutionMutation = useMutation({
    mutationFn: (payload: { language: string; code: string }) =>
      adminApi.benchmarkRunner<{
        latencyMs: number;
        stdout: string;
        stderr: string;
        exitCode: number;
        success: boolean;
      }>(payload),
    onSuccess: (res) => {
      setBenchmarkResult(res);
      toast.success(`Benchmark finished in ${res.latencyMs}ms`);
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.runner() });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Execution error');
    },
  });

  const handleLanguageChange = (lang: 'python' | 'cpp' | 'java') => {
    setSelectedLanguage(lang);
    if (lang === 'python') {
      setTestCode(
        'import sys\nprint("BigO Runner Container Diagnostic OK")\nprint(f"Python: {sys.version.split()[0]}")'
      );
    } else if (lang === 'cpp') {
      setTestCode(
        '#include <iostream>\nint main() {\n    std::cout << "BigO Runner Container Diagnostic OK (C++)" << std::endl;\n    return 0;\n}'
      );
    } else {
      setTestCode(
        'public class Main {\n    public static void main(String[] args) {\n        System.out.println("BigO Runner Container Diagnostic OK (Java)");\n    }\n}'
      );
    }
  };

  const handleRunBenchmark = () => {
    testExecutionMutation.mutate({ language: selectedLanguage, code: testCode });
  };

  const runner = data?.runner;
  const db = data?.database;
  const redis = data?.redis;
  const stats = data?.stats;

  const total = stats?.totalExecutions || 0;
  const accepted = stats?.acceptedCount || 0;
  const passRate = total > 0 ? Math.round((accepted / total) * 100) : 100;

  const statusPieData = [
    { name: 'Accepted', value: stats?.acceptedCount || 0, color: '#10b981' },
    { name: 'Wrong Answer', value: stats?.wrongAnswerCount || 0, color: '#f43f5e' },
    { name: 'Time Limit', value: stats?.tleCount || 0, color: '#f59e0b' },
  ].filter((d) => d.value > 0);

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-1 pb-6 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Runner &amp; Operations
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Container execution telemetry, infrastructure latency, sandbox diagnostics, and automation endpoints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isRefetching || isLoading}
            className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={cn('size-3.5', (isRefetching || isLoading) && 'animate-spin')} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleRunBenchmark}
            disabled={testExecutionMutation.isPending}
            className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Play className="size-3.5 fill-current" />
            <span>Run Sandbox Ping</span>
          </button>
        </div>
      </header>

      {/* 4-Column Hairline Topology Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-lg overflow-hidden">
        <div className="bg-card p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
              Piston Runner
            </span>
            <span
              className={cn(
                'text-[10px] font-mono font-semibold uppercase',
                runner?.status === 'online' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
              )}
            >
              {runner?.status || 'Checking'}
            </span>
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-foreground">
            {runner?.latencyMs ?? 0} ms
          </div>
          <p className="text-[11px] font-mono text-muted-foreground truncate" title={runner?.url}>
            {runner?.runtimesCount ?? 0} runtimes · {runner?.url || 'http://localhost:2000'}
          </p>
        </div>

        <div className="bg-card p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
              MongoDB Atlas
            </span>
            <span
              className={cn(
                'text-[10px] font-mono font-semibold uppercase',
                db?.status === 'connected'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              )}
            >
              {db?.status || 'Checking'}
            </span>
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-foreground">
            {db?.latencyMs ?? 0} ms
          </div>
          <p className="text-[11px] font-mono text-muted-foreground">Round-trip ping</p>
        </div>

        <div className="bg-card p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
              Upstash Redis
            </span>
            <span
              className={cn(
                'text-[10px] font-mono font-semibold uppercase',
                redis?.status === 'online'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-muted-foreground'
              )}
            >
              {redis?.status === 'online' ? 'Active' : 'Standby'}
            </span>
          </div>
          <div className="font-mono text-2xl font-bold text-foreground">
            {redis?.configured ? 'Connected' : 'In-Memory'}
          </div>
          <p className="text-[11px] font-mono text-muted-foreground">
            {redis?.configured ? 'Distributed rate limit' : 'Local fallback'}
          </p>
        </div>

        <div className="bg-card p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
              Execution Pass Rate
            </span>
            <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              {passRate}% passed
            </span>
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-foreground">
            {total.toLocaleString()} runs
          </div>
          <p className="text-[11px] font-mono text-muted-foreground">
            {accepted.toLocaleString()} accepted submissions
          </p>
        </div>
      </section>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8 border border-border rounded-lg bg-card p-5 sm:p-6 space-y-4">
          <div className="pb-3 border-b border-border flex items-baseline justify-between">
            <h2 className="font-display text-base font-bold text-foreground">
              Execution Volume by Language
            </h2>
            <span className="text-[11px] font-mono text-muted-foreground">All time</span>
          </div>
          <div className="h-[240px] w-full">
            {stats?.languageDistribution && stats.languageDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.languageDistribution}
                  margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="language"
                    stroke="var(--muted-foreground)"
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      borderColor: 'var(--border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#10b981" radius={[3, 3, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs font-mono text-muted-foreground">
                No submissions recorded yet.
              </div>
            )}
          </div>
        </section>

        <section className="lg:col-span-4 border border-border rounded-lg bg-card p-5 sm:p-6 space-y-4">
          <div className="pb-3 border-b border-border">
            <h2 className="font-display text-base font-bold text-foreground">Verdict Split</h2>
          </div>
          <div className="h-[240px] w-full flex flex-col items-center justify-center gap-3">
            {statusPieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={175}>
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {statusPieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        borderColor: 'var(--border)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono">
                  {statusPieData.map((item) => (
                    <div key={item.name} className="flex items-center gap-1.5">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-muted-foreground">{item.name}</span>
                      <span className="font-bold text-foreground tabular-nums">{item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <span className="text-xs font-mono text-muted-foreground">
                No executions to summarize.
              </span>
            )}
          </div>
        </section>
      </div>

      {/* Sandbox Workbench */}
      <section className="border border-border rounded-lg bg-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-foreground">
              Live Sandbox Diagnostic
            </h2>
            <p className="text-xs text-muted-foreground">
              Run a probe inside the isolated container to verify stdout, exit code, and round-trip latency.
            </p>
          </div>
          <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-xs font-mono shrink-0">
            {(['python', 'cpp', 'java'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => handleLanguageChange(lang)}
                className={cn(
                  'px-3 py-1.5 capitalize transition-colors cursor-pointer',
                  selectedLanguage === lang
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
              <span>Source Code</span>
              <span>{selectedLanguage}</span>
            </div>
            <textarea
              value={testCode}
              onChange={(e) => setTestCode(e.target.value)}
              className="w-full h-44 rounded-md border border-border bg-[#0a1410] p-3.5 font-mono text-xs text-emerald-50 focus:outline-none focus:border-emerald-500/70 resize-none"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={handleRunBenchmark}
              disabled={testExecutionMutation.isPending}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Play className="size-3.5 fill-current" />
              <span>
                {testExecutionMutation.isPending ? 'Executing...' : 'Execute Diagnostic'}
              </span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
              <span>Container Output</span>
              {benchmarkResult && (
                <span className="text-emerald-600 dark:text-emerald-400">
                  {benchmarkResult.latencyMs} ms · Exit {benchmarkResult.exitCode}
                </span>
              )}
            </div>
            <div className="w-full h-44 rounded-md border border-border bg-[#07100c] p-3.5 font-mono text-xs overflow-auto">
              {benchmarkResult ? (
                <div className="space-y-2">
                  {benchmarkResult.stdout && (
                    <div>
                      <div className="text-emerald-400 text-[10px] uppercase tracking-wider mb-1">
                        STDOUT
                      </div>
                      <pre className="text-emerald-200 whitespace-pre-wrap">
                        {benchmarkResult.stdout}
                      </pre>
                    </div>
                  )}
                  {benchmarkResult.stderr && (
                    <div>
                      <div className="text-rose-400 text-[10px] uppercase tracking-wider mb-1">
                        STDERR
                      </div>
                      <pre className="text-rose-300 whitespace-pre-wrap">
                        {benchmarkResult.stderr}
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-emerald-100/40 text-xs">
                  Run a probe to inspect container output.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Cron & Worker Registry */}
      <section className="border border-border rounded-lg bg-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-foreground">
            Scheduled Jobs &amp; Workers
          </h2>
          <span className="text-[11px] font-mono text-muted-foreground">
            {AUTOMATION_JOBS.length} endpoints
          </span>
        </div>
        <ul className="divide-y divide-border">
          {AUTOMATION_JOBS.map((job) => (
            <li
              key={job.path}
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-medium text-foreground">{job.name}</span>
                <code className="text-[11px] font-mono text-muted-foreground truncate">
                  {job.path}
                </code>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                {job.schedule}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
