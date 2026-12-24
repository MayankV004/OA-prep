'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ExternalLink, MessageSquare, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';
import type { FeedbackItemDTO as FeedbackItem } from '@/types/feedback';

export default function AdminFeedbackPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<FeedbackItem | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [updateStatus, setUpdateStatus] = useState<string>('resolved');

  const { data, isLoading, error, refetch, isRefetching } = useQuery(
    adminQueries.feedback<{
      items: FeedbackItem[];
      stats: {
        total: number;
        pendingCount: number;
        bugCount: number;
        feedbackCount: number;
      };
    }>({ type: typeFilter, status: statusFilter, search })
  );

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      status,
      adminNotes,
    }: {
      id: string;
      status: string;
      adminNotes?: string;
    }) => adminApi.updateFeedback(id, { status, adminNotes }),
    onSuccess: () => {
      toast.add('Report updated', { type: 'success' });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
      setSelectedItem(null);
    },
    onError: (err: Error) => {
      toast.add('Update failed', { description: err.message, type: 'error' });
    },
  });

  const bulkMutation = useMutation({
    mutationFn: (payload: { ids: string[]; status: string }) =>
      adminApi.bulkUpdateFeedback<{ modifiedCount: number }>(payload),
    onSuccess: (res) => {
      toast.add(`Updated ${res.modifiedCount} reports`, { type: 'success' });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
    },
    onError: (err: Error) => {
      toast.add('Bulk update failed', { description: err.message, type: 'error' });
    },
  });

  const items = data?.items || [];
  const stats = data?.stats || { total: 0, pendingCount: 0, bugCount: 0, feedbackCount: 0 };

  const handleOpenDetail = (item: FeedbackItem) => {
    setSelectedItem(item);
    setAdminNotes(item.adminNotes || '');
    setUpdateStatus(item.status);
  };

  const columns: Column<FeedbackItem>[] = [
    {
      id: 'title',
      header: 'Report',
      primary: true,
      sortValue: (row) => row.title,
      cell: (row) => (
        <button
          type="button"
          onClick={() => handleOpenDetail(row)}
          className="text-left min-w-0 block max-w-md group cursor-pointer"
        >
          <span className="text-xs font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors block truncate">
            {row.title}
          </span>
          <span className="text-[11px] text-muted-foreground block truncate">
            {row.name ? `${row.name} · ` : ''}
            {row.email}
          </span>
        </button>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      sortValue: (row) => row.type,
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.type === 'bug' ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
          )}
        >
          {row.type}
        </span>
      ),
    },
    {
      id: 'severity',
      header: 'Severity',
      hideBelow: 'md',
      sortValue: (row) => row.severity ?? '',
      cell: (row) =>
        row.severity ? (
          <span
            className={cn(
              'text-[10px] font-mono uppercase font-semibold',
              row.severity === 'critical' || row.severity === 'high'
                ? 'text-rose-500'
                : row.severity === 'medium'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-muted-foreground'
            )}
          >
            {row.severity}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.status === 'resolved'
              ? 'text-emerald-600 dark:text-emerald-400'
              : row.status === 'pending'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-muted-foreground'
          )}
        >
          {row.status.replace('_', ' ')}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Submitted',
      hideBelow: 'lg',
      sortValue: (row) => row.createdAt,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
          {formatDistanceToNow(parseISO(row.createdAt), { addSuffix: true })}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Feedback &amp; Bug Reports
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Triage user bug reports and product suggestions with bulk resolution actions.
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
          { label: 'Total Reports', value: stats.total },
          { label: 'Pending Action', value: stats.pendingCount, warn: stats.pendingCount > 0 },
          { label: 'Bugs Reported', value: stats.bugCount },
          { label: 'Feedback', value: stats.feedbackCount },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-card p-5 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              {kpi.label}
            </span>
            <span
              className={cn(
                'font-mono text-2xl font-bold tabular-nums',
                kpi.warn ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
              )}
            >
              {kpi.value}
            </span>
          </div>
        ))}
      </section>

      <DataTable
        data={items}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search title, description, or email…"
        exportFilename="admin-feedback"
        emptyTitle="No reports found"
        emptyDescription="No bug reports or feedback match the selected filters."
        emptyIcon={MessageSquare}
        bulkActions={(selectedIds, clear) => (
          <>
            <button
              type="button"
              disabled={bulkMutation.isPending}
              onClick={() =>
                bulkMutation.mutate(
                  { ids: selectedIds, status: 'resolved' },
                  { onSuccess: clear }
                )
              }
              className="h-7 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Mark Resolved
            </button>
            <button
              type="button"
              disabled={bulkMutation.isPending}
              onClick={() =>
                bulkMutation.mutate(
                  { ids: selectedIds, status: 'dismissed' },
                  { onSuccess: clear }
                )
              }
              className="h-7 px-3 rounded border border-border bg-card hover:bg-surface-sunken text-foreground text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              Dismiss
            </button>
          </>
        )}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-xs font-mono">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'bug', label: 'Bugs' },
                  { id: 'feedback', label: 'Feedback' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={cn(
                    'px-2.5 py-1.5 transition-colors cursor-pointer',
                    typeFilter === t.id
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_review">In Review</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
        }
        rowActions={(row) => (
          <button
            type="button"
            onClick={() => handleOpenDetail(row)}
            className="text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            Triage
          </button>
        )}
        pageSize={15}
      />

      {/* Detail & Triage Dialog */}
      {selectedItem && (
        <Dialog open={Boolean(selectedItem)} onOpenChange={(open) => !open && setSelectedItem(null)}>
          <DialogContent className="sm:max-w-xl p-0 gap-0 overflow-hidden">
            <DialogHeader className="px-6 py-4 border-b border-border space-y-1.5 text-left">
              <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-[0.14em]">
                <span className={selectedItem.type === 'bug' ? 'text-rose-500 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
                  {selectedItem.type}
                </span>
                {selectedItem.severity && (
                  <span className="text-muted-foreground">{selectedItem.severity}</span>
                )}
                {selectedItem.category && (
                  <span className="text-muted-foreground">{selectedItem.category}</span>
                )}
              </div>
              <DialogTitle className="font-display text-base font-bold text-foreground">
                {selectedItem.title}
              </DialogTitle>
              <DialogDescription className="text-xs font-mono text-muted-foreground">
                {selectedItem.name || 'User'} ({selectedItem.email}) ·{' '}
                {new Date(selectedItem.createdAt).toLocaleString()}
              </DialogDescription>
            </DialogHeader>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-md border border-border bg-surface-sunken/30 space-y-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                  Description
                </span>
                <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                  {selectedItem.description}
                </p>
              </div>

              {selectedItem.pageUrl && (
                <a
                  href={selectedItem.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline truncate max-w-full"
                >
                  <span className="truncate">{selectedItem.pageUrl}</span>
                  <ExternalLink className="size-3 shrink-0" />
                </a>
              )}

              <div className="pt-4 border-t border-border space-y-3">
                <div className="space-y-1.5 max-w-xs">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                    Status
                  </label>
                  <select
                    value={updateStatus}
                    onChange={(e) => setUpdateStatus(e.target.value)}
                    className="w-full h-9 px-3 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                    <option value="dismissed">Dismissed</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                    Resolution Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Add triage notes or fix commit hashes…"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    className="w-full p-3 rounded-md border border-border bg-surface-sunken/40 text-xs text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:border-emerald-500/70 resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-surface-sunken/25 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({
                    id: selectedItem._id,
                    status: updateStatus,
                    adminNotes,
                  })
                }
                className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
