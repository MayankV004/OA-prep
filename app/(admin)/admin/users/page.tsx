'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ArrowUpRight, Mail, Users } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/toast';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';

interface UserRow {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  disabled: boolean;
  emailVerified?: boolean;
  createdAt: string;
  lastSeenAt?: string;
}

type RoleFilter = 'all' | 'admin' | 'user';
type StatusFilter = 'all' | 'active' | 'disabled' | 'unverified';
type BulkKind = 'disable' | 'delete';

export default function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [bulk, setBulk] = useState<{
    kind: BulkKind;
    ids: string[];
    clear: () => void;
  } | null>(null);

  const queryClient = useQueryClient();
  const toast = useToast();

  const { data, isLoading, error } = useQuery(
    adminQueries.users<{ data: UserRow[] }>(search, 200)
  );

  const users = useMemo(() => data?.data ?? [], [data]);
  const activeCount = users.filter((u) => !u.disabled).length;
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const unverifiedCount = users.filter((u) => !u.emailVerified).length;

  const rows = useMemo(() => {
    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (statusFilter === 'active' && user.disabled) return false;
      if (statusFilter === 'disabled' && !user.disabled) return false;
      if (statusFilter === 'unverified' && user.emailVerified) return false;
      return true;
    });
  }, [users, roleFilter, statusFilter]);

  const bulkMutation = useMutation({
    mutationFn: async ({ kind, ids }: { kind: BulkKind; ids: string[] }) => {
      const settled = await Promise.allSettled(
        ids.map((id) =>
          kind === 'delete' ? adminApi.deleteUser(id) : adminApi.setUserDisabled(id, true)
        )
      );
      const succeeded = settled.filter((r) => r.status === 'fulfilled').length;
      return { succeeded, failed: settled.length - succeeded, kind };
    },
    onSuccess: ({ succeeded, failed, kind }) => {
      const verb = kind === 'delete' ? 'deleted' : 'disabled';
      toast.add(
        failed === 0
          ? `${succeeded} ${succeeded === 1 ? 'user' : 'users'} ${verb}`
          : `${succeeded} succeeded, ${failed} failed`,
        { type: failed === 0 ? 'success' : 'error' }
      );
    },
    onError: (err: unknown) => {
      toast.add('Bulk action failed', {
        description: err instanceof Error ? err.message : 'Please try again.',
        type: 'error',
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
      bulk?.clear();
      setBulk(null);
    },
  });

  const columns: Column<UserRow>[] = [
    {
      id: 'user',
      header: 'Candidate',
      primary: true,
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <span className="text-xs font-semibold text-foreground block truncate">
            {row.name}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground block truncate">
            {row.email}
          </span>
        </div>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      sortValue: (row) => row.role,
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.role === 'admin'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-muted-foreground'
          )}
        >
          {row.role}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (row) => (row.disabled ? 1 : 0),
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.disabled ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
          )}
        >
          {row.disabled ? 'Disabled' : row.emailVerified ? 'Verified' : 'Active'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Joined',
      hideBelow: 'lg',
      sortValue: (row) => row.createdAt ?? null,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
          {row.createdAt ? formatDistanceToNow(parseISO(row.createdAt), { addSuffix: true }) : '—'}
        </span>
      ),
    },
    {
      id: 'lastSeenAt',
      header: 'Last Seen',
      hideBelow: 'lg',
      sortValue: (row) => row.lastSeenAt ?? null,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
          {row.lastSeenAt ? formatDistanceToNow(parseISO(row.lastSeenAt), { addSuffix: true }) : '—'}
        </span>
      ),
    },
  ];

  const bulkCount = bulk?.ids.length ?? 0;

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Candidates
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Filter by role or verification status, export CSV, or run bulk disable/delete actions.
          </p>
        </div>

        <Link
          href="/admin/invites"
          className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
        >
          <Mail className="size-3.5" />
          <span>Invite User</span>
        </Link>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-lg overflow-hidden">
        {[
          { label: 'Loaded', value: users.length },
          { label: 'Active', value: activeCount, accent: true },
          { label: 'Admins', value: adminCount },
          { label: 'Unverified', value: unverifiedCount },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-card p-5 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              {kpi.label}
            </span>
            <span
              className={cn(
                'font-mono text-2xl font-bold tabular-nums',
                kpi.accent ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
              )}
            >
              {kpi.value}
            </span>
          </div>
        ))}
      </section>

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or email…"
        exportFilename="admin-candidates"
        emptyTitle="No candidates found"
        emptyDescription="No accounts match the selected filters."
        emptyIcon={Users}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-xs font-mono">
              {(['all', 'admin', 'user'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={cn(
                    'px-2.5 py-1.5 capitalize transition-colors cursor-pointer',
                    roleFilter === r
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {r}
                </button>
              ))}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="h-9 rounded-md border border-border bg-surface-sunken/40 px-3 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>
        }
        rowActions={(row) => (
          <Link
            href={`/admin/users/${row._id}`}
            className="inline-flex items-center gap-1 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <span>Inspect</span>
            <ArrowUpRight className="size-3" />
          </Link>
        )}
        bulkActions={(ids, clear) => (
          <>
            <button
              type="button"
              onClick={() => setBulk({ kind: 'disable', ids, clear })}
              className="h-7 px-3 rounded border border-border bg-card hover:bg-surface-sunken text-foreground text-xs font-medium cursor-pointer"
            >
              Disable
            </button>
            <button
              type="button"
              onClick={() => setBulk({ kind: 'delete', ids, clear })}
              className="h-7 px-3 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
            >
              Delete
            </button>
          </>
        )}
        pageSize={15}
      />

      <ConfirmDialog
        open={bulk !== null}
        onOpenChange={(open) => {
          if (!open && !bulkMutation.isPending) setBulk(null);
        }}
        itemName={`${bulkCount} ${bulkCount === 1 ? 'user' : 'users'}`}
        action={bulk?.kind === 'delete' ? 'delete' : 'disable'}
        confirmLabel={
          bulk?.kind === 'delete' ? `Yes, delete ${bulkCount}` : `Yes, disable ${bulkCount}`
        }
        pending={bulkMutation.isPending}
        onConfirm={() => {
          if (!bulk) return;
          bulkMutation.mutate({ kind: bulk.kind, ids: bulk.ids });
        }}
      />
    </div>
  );
}
