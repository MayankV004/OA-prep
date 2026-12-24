'use client';

import { use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatDistanceToNow, parseISO } from 'date-fns';
import {
  ArrowLeft,
  Ban,
  CheckCircle,
  Shield,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';

interface UserDetail {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  disabled: boolean;
  createdAt: string;
  lastSeenAt?: string;
  totalProblems: number;
  completedProblems: number;
}

type PendingAction = 'demote' | 'disable' | 'delete';

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [confirming, setConfirming] = useState<PendingAction | null>(null);

  const { data: user, isLoading } = useQuery(
    adminQueries.userDetail<UserDetail>(id)
  );

  const roleMutation = useMutation({
    mutationFn: async (role: 'admin' | 'user') => {
      await adminApi.setUserRole(id, role);
      return role;
    },
    onSuccess: (role) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.userDetail(id) });
      setConfirming(null);
      toast.add(role === 'admin' ? 'Promoted to admin' : 'Demoted to user', {
        description: `${user?.name ?? 'This account'} now has ${
          role === 'admin' ? 'full admin access' : 'standard access'
        }.`,
        type: 'success',
      });
    },
    onError: (err: Error) =>
      toast.add('Could not change role', {
        description: err?.message ?? 'Please try again.',
        type: 'error',
      }),
  });

  const disableMutation = useMutation({
    mutationFn: async (disabled: boolean) => {
      await adminApi.setUserDisabled(id, disabled);
      return disabled;
    },
    onSuccess: (disabled) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.userDetail(id) });
      setConfirming(null);
      toast.add(disabled ? 'Account disabled' : 'Account enabled', {
        description: disabled
          ? `${user?.name ?? 'This account'} can no longer sign in.`
          : `${user?.name ?? 'This account'} can sign in again.`,
        type: 'success',
      });
    },
    onError: (err: Error) =>
      toast.add('Could not update status', {
        description: err?.message ?? 'Please try again.',
        type: 'error',
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await adminApi.deleteUser(id, true);
      router.push('/admin/users');
    },
    onSuccess: () => {
      setConfirming(null);
      toast.add('User deleted', {
        description: `${user?.name ?? 'The account'} and all its data were removed.`,
        type: 'success',
      });
    },
    onError: (err: Error) =>
      toast.add('Could not delete user', {
        description: err?.message ?? 'Please try again.',
        type: 'error',
      }),
  });

  if (isLoading) {
    return (
      <div className="w-full pb-20 space-y-6">
        <Skeleton className="h-4 w-28 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-8 border-t border-border pt-6">
          <div className="space-y-4">
            <Skeleton className="size-16 rounded-full" />
            <Skeleton className="h-7 w-48 rounded" />
            <Skeleton className="h-4 w-56 rounded" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-52 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full border border-border rounded-lg bg-card p-12 text-center space-y-3">
        <h2 className="font-display text-lg font-bold text-foreground">Candidate not found</h2>
        <p className="text-xs font-mono text-muted-foreground">
          This account may have been deleted or the ID is invalid.
        </p>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-border text-xs font-medium text-foreground hover:bg-surface-sunken/50 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to candidates</span>
        </Link>
      </div>
    );
  }

  const completionPct = user.totalProblems
    ? Math.round((user.completedProblems / user.totalProblems) * 100)
    : 0;

  const isPending =
    roleMutation.isPending || disableMutation.isPending || deleteMutation.isPending;

  return (
    <div className="w-full pb-20 space-y-6">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="size-3.5" />
        <span>All candidates</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] items-start border-t border-border">
        {/* Left Identity Spine */}
        <aside className="py-6 lg:py-8 lg:pr-8 lg:border-r border-b lg:border-b-0 border-border space-y-6">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em]">
            <span className={user.role === 'admin' ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-muted-foreground'}>
              {user.role}
            </span>
            <span className={user.disabled ? 'text-rose-500 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
              {user.disabled ? 'Disabled' : 'Active'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="grid size-16 shrink-0 place-items-center rounded-full bg-emerald-600 text-xl font-mono font-bold text-white ring-1 ring-emerald-500/40">
              {user.name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div className="min-w-0 space-y-0.5">
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground truncate">
                {user.name}
              </h1>
              <p className="text-[11px] font-mono text-muted-foreground break-all">{user.email}</p>
            </div>
          </div>

          <dl className="divide-y divide-border/70 border-y border-border/70 text-xs">
            <div className="py-3 flex items-center justify-between gap-2">
              <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Account ID
              </dt>
              <dd className="font-mono text-[11px] text-foreground truncate max-w-[160px]">
                {user._id}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Joined
              </dt>
              <dd className="font-mono text-[11px] text-foreground">
                {user.createdAt
                  ? formatDistanceToNow(parseISO(user.createdAt), { addSuffix: true })
                  : '—'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Last Seen
              </dt>
              <dd className="font-mono text-[11px] text-foreground">
                {user.lastSeenAt
                  ? formatDistanceToNow(parseISO(user.lastSeenAt), { addSuffix: true })
                  : 'Never'}
              </dd>
            </div>
          </dl>

          <Link
            href="/admin/billing"
            className="w-full h-9 px-3 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center justify-center transition-colors"
          >
            Manage Subscription
          </Link>
        </aside>

        {/* Right Telemetry & Controls */}
        <main className="py-6 lg:py-8 lg:pl-9 xl:pl-12 space-y-8 min-w-0">
          {/* Progress KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-border border border-border rounded-lg overflow-hidden">
            <div className="bg-card p-5 space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                Completed
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                {user.completedProblems}
              </span>
            </div>

            <div className="bg-card p-5 space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                Tracked Problems
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                {user.totalProblems}
              </span>
            </div>

            <div className="bg-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                  Completion
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {completionPct}%
                </span>
              </div>
              <div className="h-[3px] w-full rounded-full bg-surface-sunken overflow-hidden">
                <div
                  style={{ width: `${completionPct}%` }}
                  className="h-full bg-emerald-500 rounded-full transition-[width] duration-500"
                />
              </div>
              <span className="text-[11px] font-mono text-muted-foreground block tabular-nums">
                {user.completedProblems} of {user.totalProblems}
              </span>
            </div>
          </section>

          {/* Governance Actions */}
          <section className="border border-border rounded-lg bg-card overflow-hidden divide-y divide-border">
            <div className="px-6 py-4 bg-surface-sunken/25">
              <h2 className="font-display text-sm font-bold text-foreground">
                Administrative Actions
              </h2>
            </div>

            <div className="p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5 min-w-0">
                <span className="text-sm font-semibold text-foreground block">
                  {user.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                </span>
                <span className="text-xs text-muted-foreground block">
                  {user.role === 'admin'
                    ? 'Revoke access to every admin screen immediately.'
                    : 'Grant full administrative privileges across the platform.'}
                </span>
              </div>

              {user.role === 'admin' ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setConfirming('demote')}
                  className="h-9 px-4 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShieldOff className="size-3.5" />
                  <span>Demote</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => roleMutation.mutate('admin')}
                  className="h-9 px-4 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/15 text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Shield className="size-3.5" />
                  <span>Promote to Admin</span>
                </button>
              )}
            </div>

            <div className="p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5 min-w-0">
                <span className="text-sm font-semibold text-foreground block">
                  {user.disabled ? 'Enable Account' : 'Disable Account'}
                </span>
                <span className="text-xs text-muted-foreground block">
                  {user.disabled
                    ? 'Restore sign-in access for this candidate.'
                    : 'Block sign-in without deleting any stored progress.'}
                </span>
              </div>

              {user.disabled ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => disableMutation.mutate(false)}
                  className="h-9 px-4 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/15 text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle className="size-3.5" />
                  <span>Enable Account</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setConfirming('disable')}
                  className="h-9 px-4 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Ban className="size-3.5" />
                  <span>Disable Account</span>
                </button>
              )}
            </div>

            <div className={cn('p-6 flex flex-wrap items-center justify-between gap-4 bg-rose-500/[0.04]')}>
              <div className="space-y-0.5 min-w-0">
                <span className="text-sm font-semibold text-rose-500 block">
                  Delete Account Permanently
                </span>
                <span className="text-xs text-muted-foreground block">
                  Wipes the user document and all tracked problem/progress data. Irreversible.
                </span>
              </div>

              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirming('delete')}
                className="h-9 px-4 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                <span>Delete User</span>
              </button>
            </div>
          </section>
        </main>
      </div>

      <ConfirmDialog
        open={confirming === 'demote'}
        onOpenChange={(open) => {
          if (!open && !isPending) setConfirming(null);
        }}
        itemName={user.name}
        action="demote"
        confirmLabel="Yes, demote"
        pending={roleMutation.isPending}
        onConfirm={() => roleMutation.mutate('user')}
      />

      <ConfirmDialog
        open={confirming === 'disable'}
        onOpenChange={(open) => {
          if (!open && !isPending) setConfirming(null);
        }}
        itemName={user.name}
        action="disable"
        confirmLabel="Yes, disable"
        pending={disableMutation.isPending}
        onConfirm={() => disableMutation.mutate(true)}
      />

      <ConfirmDialog
        open={confirming === 'delete'}
        onOpenChange={(open) => {
          if (!open && !isPending) setConfirming(null);
        }}
        itemName={user.name}
        action="delete"
        confirmLabel="Yes, delete permanently"
        pending={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
