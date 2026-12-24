'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { adminQueries } from '@/lib/queries/admin';

interface ActivityRow {
  _id: string;
  actorId: string;
  targetUserId: string;
  kind: string;
  entity?: { type: string; title?: string };
  metadata?: Record<string, unknown>;
  createdAt: string;
}

function kindTone(kind: string): string {
  if (kind.endsWith('.completed')) return 'text-emerald-600 dark:text-emerald-400';
  if (kind.endsWith('.deleted') || kind.endsWith('.removed')) return 'text-rose-500';
  if (kind.endsWith('.added') || kind.endsWith('.created')) return 'text-sky-500';
  if (kind.startsWith('user.') || kind.startsWith('settings.')) return 'text-amber-600 dark:text-amber-400';
  return 'text-foreground';
}

export default function AdminActivityPage() {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const { data, isLoading, error } = useQuery(
    adminQueries.activity<{ data: ActivityRow[] }>({
      kind: kindFilter || undefined,
      from: from || undefined,
      to: to || undefined,
      q: search || undefined,
    })
  );

  const rows = data?.data ?? [];
  const distinctKinds = new Set(rows.map((row) => row.kind)).size;
  const hasFilters = Boolean(from || to || kindFilter);

  const columns: Column<ActivityRow>[] = [
    {
      id: 'kind',
      header: 'Event',
      primary: true,
      sortValue: (row) => row.kind,
      cell: (row) => (
        <span className={cn('font-mono text-xs font-semibold', kindTone(row.kind))}>
          {row.kind}
        </span>
      ),
    },
    {
      id: 'entity',
      header: 'Entity',
      hideBelow: 'md',
      sortValue: (row) => row.entity?.title ?? row.entity?.type ?? null,
      cell: (row) =>
        row.entity ? (
          <div className="min-w-0">
            <span className="text-xs font-medium text-foreground block truncate">
              {row.entity.title || row.entity.type}
            </span>
            <span className="text-[10px] font-mono uppercase text-muted-foreground">
              {row.entity.type}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: 'createdAt',
      header: 'Time',
      sortValue: (row) => row.createdAt ?? null,
      cell: (row) =>
        row.createdAt ? (
          <span
            title={format(parseISO(row.createdAt), 'PPpp')}
            className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap"
          >
            {formatDistanceToNow(parseISO(row.createdAt), { addSuffix: true })}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: 'actorId',
      header: 'Actor',
      hideBelow: 'lg',
      sortValue: (row) => row.actorId ?? null,
      cell: (row) => (
        <span className="font-mono text-[11px] text-muted-foreground">
          {row.actorId ? row.actorId.slice(-8) : '—'}
        </span>
      ),
    },
    {
      id: 'metadata',
      header: 'Metadata',
      hideBelow: 'lg',
      className: 'max-w-xs',
      cell: (row) =>
        row.metadata && Object.keys(row.metadata).length > 0 ? (
          <span
            className="block truncate font-mono text-[11px] text-muted-foreground"
            title={JSON.stringify(row.metadata)}
          >
            {JSON.stringify(row.metadata)}
          </span>
        ) : (
          <span className="text-[11px] font-mono text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Activity Log
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Platform-wide audit stream with server-side search by event kind, entity title, IP, or date range.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs font-mono shrink-0">
          <div>
            <span className="text-muted-foreground block text-[10px] uppercase tracking-wider">
              Events
            </span>
            <span className="text-lg font-bold tabular-nums text-foreground">{rows.length}</span>
          </div>
          <div className="pl-6 border-l border-border">
            <span className="text-muted-foreground block text-[10px] uppercase tracking-wider">
              Kinds
            </span>
            <span className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {distinctKinds}
            </span>
          </div>
        </div>
      </header>

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search events, titles, or IP…"
        exportFilename="admin-activity-log"
        emptyTitle="No activity events"
        emptyDescription="Events appear here as users and admins interact with the platform."
        emptyIcon={Activity}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <input
              placeholder="Exact kind (e.g. problem.completed)"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              className="h-9 px-3 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-emerald-500/70 w-56"
            />
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              aria-label="From date"
              className="h-9 px-2.5 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70"
            />
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              aria-label="To date"
              className="h-9 px-2.5 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70"
            />
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setKindFilter('');
                  setFrom('');
                  setTo('');
                }}
                className="h-9 px-2.5 text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        }
        pageSize={20}
      />
    </div>
  );
}
