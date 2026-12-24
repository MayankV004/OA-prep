'use client';

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { Mail, Plus, RotateCw, Trash2 } from 'lucide-react';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { SlideOver } from '@/components/admin/SlideOver';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api/client';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';

interface Invite {
  _id: string;
  email: string;
  name?: string;
  role: string;
  status: string;
  sentAt: string;
  expiresAt: string;
}

const STATUS_TABS = ['pending', 'accepted', 'revoked'] as const;

function relative(iso: string | undefined) {
  if (!iso) return '—';
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return '—';
  }
}

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

export default function AdminInvitesPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<Invite | null>(null);

  const { data, isLoading, error } = useQuery(adminQueries.invites<unknown>(statusFilter));

  const invites = useMemo<Invite[]>(
    () =>
      Array.isArray(data)
        ? (data as Invite[])
        : ((data as { data?: Invite[] } | undefined)?.data ?? []),
    [data]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invites;
    return invites.filter(
      (inv) =>
        inv.email.toLowerCase().includes(q) ||
        (inv.name ?? '').toLowerCase().includes(q) ||
        inv.role.toLowerCase().includes(q)
    );
  }, [invites, search]);

  const inviteMutation = useMutation({
    mutationFn: () => adminApi.createInvite({ email, name: name || undefined, role }),
    onSuccess: () => {
      toast.add('Invite sent', { description: `Emailed ${email}.`, type: 'success' });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.invites() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
      setEmail('');
      setName('');
      setRole('user');
      setComposeOpen(false);
    },
    onError: (err: unknown) => {
      toast.add('Could not send invite', {
        description: err instanceof ApiError ? err.message : 'Please try again.',
        type: 'error',
      });
    },
  });

  const resendMutation = useMutation({
    mutationFn: (id: string) => adminApi.resendInvite(id),
    onSuccess: () => {
      toast.add('Invite resent with a fresh link', { type: 'success' });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.invites() });
    },
    onError: (err: unknown) => {
      toast.add('Could not resend invite', {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => adminApi.revokeInvite(id),
    onSuccess: () => {
      toast.add('Invite revoked', { type: 'success' });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.invites() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
      setRevokeTarget(null);
    },
    onError: (err: unknown) => {
      toast.add('Could not revoke invite', {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const bulkRevokeMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(ids.map((id) => adminApi.revokeInvite(id)));
      return {
        succeeded: results.filter((r) => r.status === 'fulfilled').length,
        failed: results.filter((r) => r.status === 'rejected').length,
      };
    },
    onSuccess: ({ succeeded, failed }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.invites() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
      toast.add(`${succeeded} revoked${failed ? `, ${failed} failed` : ''}`, {
        type: failed ? 'error' : 'success',
      });
    },
  });

  const columns: Column<Invite>[] = [
    {
      id: 'email',
      header: 'Recipient',
      primary: true,
      sortValue: (row) => row.email,
      cell: (row) => (
        <div className="min-w-0">
          <span className="text-xs font-semibold text-foreground block truncate">{row.email}</span>
          {row.name && (
            <span className="text-[11px] text-muted-foreground block truncate">{row.name}</span>
          )}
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
      sortValue: (row) => row.status,
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.status === 'accepted'
              ? 'text-emerald-600 dark:text-emerald-400'
              : row.status === 'revoked'
                ? 'text-rose-500'
                : 'text-amber-600 dark:text-amber-400'
          )}
        >
          {row.status}
        </span>
      ),
    },
    {
      id: 'sentAt',
      header: 'Sent',
      hideBelow: 'md',
      sortValue: (row) => row.sentAt,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.sentAt)}
        </span>
      ),
    },
    {
      id: 'expiresAt',
      header: 'Expires',
      hideBelow: 'lg',
      sortValue: (row) => row.expiresAt,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.expiresAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Invites
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Send email invitations, resend fresh tokens, or revoke pending links individually or in bulk.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="size-3.5" />
          <span>Invite User</span>
        </button>
      </header>

      <nav className="flex items-center gap-6 border-b border-border">
        {STATUS_TABS.map((status) => {
          const isActive = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={cn(
                'relative pb-3 text-xs font-medium capitalize transition-colors cursor-pointer',
                isActive
                  ? 'text-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {status}
              {isActive && (
                <span className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500" />
              )}
            </button>
          );
        })}
      </nav>

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invites by email or name…"
        exportFilename={`admin-invites-${statusFilter}`}
        emptyTitle={`No ${statusFilter} invites`}
        emptyDescription="Send an invitation link to onboard a user or admin."
        emptyIcon={Mail}
        bulkActions={
          statusFilter === 'pending'
            ? (ids, clear) => (
                <button
                  type="button"
                  disabled={bulkRevokeMutation.isPending}
                  onClick={() => bulkRevokeMutation.mutate(ids, { onSuccess: clear })}
                  className="h-7 px-3 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Revoke Selected
                </button>
              )
            : undefined
        }
        rowActions={(row) =>
          row.status === 'pending' ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                title="Resend invite"
                aria-label={`Resend invite to ${row.email}`}
                disabled={resendMutation.isPending}
                onClick={() => resendMutation.mutate(row._id)}
                className="size-8 rounded-md text-muted-foreground hover:text-emerald-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCw className="size-3.5" />
              </button>
              <button
                type="button"
                title="Revoke invite"
                aria-label={`Revoke invite for ${row.email}`}
                onClick={() => setRevokeTarget(row)}
                className="size-8 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ) : null
        }
        pageSize={15}
      />

      <SlideOver
        open={composeOpen}
        onOpenChange={setComposeOpen}
        title="Send Invite"
        description="A single-use onboarding link will be emailed to the recipient."
        width="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setComposeOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={inviteMutation.isPending || !email.trim()}
              onClick={() => inviteMutation.mutate()}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {inviteMutation.isPending ? 'Sending...' : 'Send Invite'}
            </button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            inviteMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="invite-email" className={labelClassName}>
              Email Address *
            </label>
            <input
              id="invite-email"
              type="email"
              required
              placeholder="candidate@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={fieldClassName}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="invite-name" className={labelClassName}>
              Name (Optional)
            </label>
            <input
              id="invite-name"
              placeholder="Ada Lovelace"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={fieldClassName}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="invite-role" className={labelClassName}>
              Role
            </label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'user' | 'admin')}
              className={`${fieldClassName} cursor-pointer`}
            >
              <option value="user">Candidate (User)</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
        </form>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        itemName={revokeTarget?.email ?? 'this invite'}
        action="revoke"
        confirmLabel="Yes, revoke"
        pending={revokeMutation.isPending}
        onConfirm={() => revokeTarget && revokeMutation.mutate(revokeTarget._id)}
      />
    </div>
  );
}
