'use client';

import { use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatDistanceToNow, parseISO } from 'date-fns';
import {
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Check,
  CheckCircle,
  Download,
  Loader2,
  Shield,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';

interface UserDetail {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  bio?: string;
  college?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
  role: 'admin' | 'user';
  disabled: boolean;
  emailVerified?: boolean;
  createdAt: string;
  lastSeenAt?: string;
  totalProblems: number;
  completedProblems: number;
  revisionCount: number;
  notesCount: number;
  subscription: {
    plan: string;
    status: string;
    provider?: string;
    currentPeriodEnd?: string;
    cancelAtPeriodEnd?: boolean;
    aiCreditsQuota?: number;
    aiCreditsUsed?: number;
    metadata?: { promoCode?: string; grantedByAdmin?: boolean };
  } | null;
  cpProfile: {
    compositeScore?: number;
    codeforces?: { handle?: string; rating?: number; rank?: string; maxRating?: number };
    leetcode?: { username?: string; rating?: number; topPercentage?: number };
    codechef?: { handle?: string; rating?: number; stars?: string };
    atcoder?: { handle?: string; rating?: number; color?: string };
  } | null;
  recentSubmissions: Array<{
    _id: string;
    assessmentId?: { title?: string; company?: string; slug?: string };
    totalScore: number;
    maxScore: number;
    passed: boolean;
    cheatingRiskPercentage: number;
    integrityVerdict: string;
    createdAt: string;
  }>;
  feedbackItems: Array<{
    _id: string;
    type: string;
    title: string;
    status: string;
    severity?: string;
    createdAt: string;
  }>;
  recentActivity: Array<{
    _id: string;
    kind: string;
    entity?: { title?: string; type?: string };
    createdAt: string;
  }>;
}

type TabKey = 'overview' | 'submissions' | 'cp' | 'activity' | 'controls';
type PendingAction = 'demote' | 'disable' | 'delete' | 'revoke';

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

function rel(iso?: string) {
  if (!iso) return '—';
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return '—';
  }
}

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [confirming, setConfirming] = useState<PendingAction | null>(null);

  // Control drafts
  const [profileDraft, setProfileDraft] = useState<{
    name: string;
    phone: string;
    college: string;
    bio: string;
    emailVerified: boolean;
    aiCreditsQuota: number;
  } | null>(null);

  const [grantPlan, setGrantPlan] = useState<'pro_monthly' | 'pro_annual' | 'oa_pass'>('pro_monthly');
  const [grantDays, setGrantDays] = useState(30);

  const { data: user, isLoading } = useQuery(adminQueries.userDetail<UserDetail>(id));

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.userDetail(id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.users() });
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.billing() });
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
  };

  const roleMutation = useMutation({
    mutationFn: (role: 'admin' | 'user') => adminApi.setUserRole(id, role),
    onSuccess: (_, role) => {
      invalidate();
      setConfirming(null);
      toast.add(role === 'admin' ? 'Promoted to admin' : 'Demoted to user', { type: 'success' });
    },
    onError: (err: Error) => toast.add('Role update failed', { description: err.message, type: 'error' }),
  });

  const disableMutation = useMutation({
    mutationFn: (disabled: boolean) => adminApi.setUserDisabled(id, disabled),
    onSuccess: (_, disabled) => {
      invalidate();
      setConfirming(null);
      toast.add(disabled ? 'Account disabled' : 'Account enabled', { type: 'success' });
    },
    onError: (err: Error) => toast.add('Status update failed', { description: err.message, type: 'error' }),
  });

  const updateProfileMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminApi.updateUserProfile(id, payload),
    onSuccess: () => {
      invalidate();
      setProfileDraft(null);
      toast.add('Candidate profile updated', { type: 'success' });
    },
    onError: (err: Error) => toast.add('Update failed', { description: err.message, type: 'error' }),
  });

  const subMutation = useMutation({
    mutationFn: (payload: { action: 'grant' | 'revoke'; plan?: string; durationDays?: number }) =>
      adminApi.grantSubscription<{ message?: string }>({ userId: id, ...payload }),
    onSuccess: (res) => {
      invalidate();
      setConfirming(null);
      toast.add(res?.message || 'Subscription updated', { type: 'success' });
    },
    onError: (err: Error) => toast.add('Subscription update failed', { description: err.message, type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await adminApi.deleteUser(id, true);
      router.push('/admin/users');
    },
    onSuccess: () => toast.add('Candidate deleted permanently', { type: 'success' }),
    onError: (err: Error) => toast.add('Delete failed', { description: err.message, type: 'error' }),
  });

  const handleExportDossier = () => {
    if (!user) return;
    const blob = new Blob([JSON.stringify(user, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `candidate-${user.email.replace(/[^a-z0-9]/gi, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="w-full pb-20 space-y-6">
        <Skeleton className="h-4 w-28 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] gap-8 border-t border-border pt-6">
          <div className="space-y-4">
            <Skeleton className="size-16 rounded-full" />
            <Skeleton className="h-7 w-48 rounded" />
            <Skeleton className="h-4 w-56 rounded" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full border border-border rounded-lg bg-card p-12 text-center space-y-3">
        <h2 className="font-display text-lg font-bold text-foreground">Candidate not found</h2>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-border text-xs font-medium text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to candidates</span>
        </Link>
      </div>
    );
  }

  const formValues = profileDraft ?? {
    name: user.name || '',
    phone: user.phone || '',
    college: user.college || '',
    bio: user.bio || '',
    emailVerified: Boolean(user.emailVerified),
    aiCreditsQuota: user.subscription?.aiCreditsQuota ?? 0,
  };

  const completionPct = user.totalProblems
    ? Math.round((user.completedProblems / user.totalProblems) * 100)
    : 0;

  const recentSubmissions = user.recentSubmissions ?? [];
  const feedbackItems = user.feedbackItems ?? [];
  const recentActivity = user.recentActivity ?? [];
  const revisionCount = user.revisionCount ?? 0;
  const notesCount = user.notesCount ?? 0;

  const isProActive =
    user.subscription &&
    user.subscription.status === 'active' &&
    user.subscription.plan !== 'free';

  const isPending =
    roleMutation.isPending ||
    disableMutation.isPending ||
    deleteMutation.isPending ||
    subMutation.isPending ||
    updateProfileMutation.isPending;

  const cpEntries = [
    {
      name: 'Codeforces',
      handle: user.cpProfile?.codeforces?.handle,
      rating: user.cpProfile?.codeforces?.rating,
      meta: user.cpProfile?.codeforces?.rank || '',
    },
    {
      name: 'LeetCode',
      handle: user.cpProfile?.leetcode?.username,
      rating: user.cpProfile?.leetcode?.rating,
      meta: user.cpProfile?.leetcode?.topPercentage
        ? `Top ${user.cpProfile.leetcode.topPercentage}%`
        : '',
    },
    {
      name: 'CodeChef',
      handle: user.cpProfile?.codechef?.handle,
      rating: user.cpProfile?.codechef?.rating,
      meta: user.cpProfile?.codechef?.stars || '',
    },
    {
      name: 'AtCoder',
      handle: user.cpProfile?.atcoder?.handle,
      rating: user.cpProfile?.atcoder?.rating,
      meta: user.cpProfile?.atcoder?.color || '',
    },
  ];

  const tabs: { id: TabKey; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'submissions', label: `OA Submissions (${recentSubmissions.length})` },
    { id: 'cp', label: 'CP Handles' },
    { id: 'activity', label: `Feedback & Log (${feedbackItems.length})` },
    { id: 'controls', label: 'Controls' },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>All candidates</span>
        </Link>

        <button
          type="button"
          onClick={handleExportDossier}
          className="h-8 px-3 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-mono text-foreground inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="size-3.5" />
          <span>Export JSON</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] items-start border-t border-border">
        {/* Left Identity Spine */}
        <aside className="py-6 lg:py-8 lg:pr-8 lg:border-r border-b lg:border-b-0 border-border space-y-6">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em]">
            <span
              className={cn(
                'font-semibold',
                user.role === 'admin'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-muted-foreground'
              )}
            >
              {user.role}
            </span>
            <span
              className={cn(
                'font-semibold',
                user.disabled ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
              )}
            >
              {user.disabled ? 'Disabled' : user.emailVerified ? 'Verified' : 'Unverified'}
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

          {user.bio && (
            <p className="text-xs text-muted-foreground leading-relaxed pl-3 border-l-2 border-emerald-500/50">
              {user.bio}
            </p>
          )}

          <dl className="divide-y divide-border/70 border-y border-border/70 text-xs">
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Plan
              </dt>
              <dd
                className={cn(
                  'font-mono text-[11px] font-semibold uppercase',
                  isProActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                )}
              >
                {user.subscription?.plan || 'free'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                AI Credits
              </dt>
              <dd className="font-mono text-[11px] tabular-nums text-foreground">
                {user.subscription?.aiCreditsUsed ?? 0} / {user.subscription?.aiCreditsQuota ?? 0}
              </dd>
            </div>
            {user.college && (
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  College
                </dt>
                <dd className="text-[11px] text-foreground truncate max-w-[170px]">{user.college}</dd>
              </div>
            )}
            {user.phone && (
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  Phone
                </dt>
                <dd className="font-mono text-[11px] text-foreground">{user.phone}</dd>
              </div>
            )}
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Joined
              </dt>
              <dd className="font-mono text-[11px] text-foreground">{rel(user.createdAt)}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Last Seen
              </dt>
              <dd className="font-mono text-[11px] text-foreground">{rel(user.lastSeenAt)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => setActiveTab('controls')}
            className="w-full h-9 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-semibold text-foreground cursor-pointer transition-colors"
          >
            Edit &amp; Manage Controls
          </button>
        </aside>

        {/* Right Workspace */}
        <main className="py-6 lg:py-8 lg:pl-9 xl:pl-12 space-y-6 min-w-0">
          <nav className="flex items-center gap-6 border-b border-border overflow-x-auto">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative pb-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0',
                    isActive
                      ? 'text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500" />
                  )}
                </button>
              );
            })}
          </nav>

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border border border-border rounded-lg overflow-hidden">
                <div className="bg-card p-5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                    Completed
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                    {user.completedProblems}
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground block">
                    {completionPct}% of {user.totalProblems}
                  </span>
                </div>
                <div className="bg-card p-5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                    Starred
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                    {revisionCount}
                  </span>
                </div>
                <div className="bg-card p-5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                    Notes
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                    {notesCount}
                  </span>
                </div>
                <div className="bg-card p-5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
                    OA Attempts
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {recentSubmissions.length}
                  </span>
                </div>
              </section>

              <section className="border border-border rounded-lg bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-foreground">Recent Activity</h2>
                </div>
                {recentActivity.length > 0 ? (
                  <ul className="divide-y divide-border">
                    {recentActivity.slice(0, 8).map((act) => (
                      <li key={act._id} className="px-5 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <span className="truncate text-foreground">
                          {act.entity?.title || act.kind}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                          {rel(act.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-8 text-center text-xs font-mono text-muted-foreground">
                    No activity events recorded for this candidate.
                  </p>
                )}
              </section>
            </div>
          )}

          {activeTab === 'submissions' && (
            <section className="border border-border rounded-lg bg-card overflow-hidden">
              {recentSubmissions.length > 0 ? (
                <ul className="divide-y divide-border">
                  {recentSubmissions.map((sub) => (
                    <li key={sub._id}>
                      <Link
                        href={`/admin/proctoring/${sub._id}`}
                        className="px-5 py-3.5 grid grid-cols-12 items-center gap-3 hover:bg-surface-sunken/35 transition-colors text-xs"
                      >
                        <div className="col-span-5 min-w-0">
                          <span className="font-semibold text-foreground block truncate">
                            {sub.assessmentId?.title || 'Assessment'}
                          </span>
                          <span className="text-[10px] font-mono uppercase text-muted-foreground">
                            {sub.assessmentId?.company || '—'} · {rel(sub.createdAt)}
                          </span>
                        </div>
                        <span className="col-span-3 font-mono tabular-nums text-foreground">
                          {sub.totalScore}/{sub.maxScore || 100}{' '}
                          <span className={sub.passed ? 'text-emerald-500' : 'text-rose-500'}>
                            {sub.passed ? 'Pass' : 'Fail'}
                          </span>
                        </span>
                        <span
                          className={cn(
                            'col-span-3 font-mono text-[11px] uppercase',
                            sub.integrityVerdict === 'flagged'
                              ? 'text-rose-500 font-semibold'
                              : sub.integrityVerdict === 'suspicious'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                          )}
                        >
                          {sub.cheatingRiskPercentage}% {sub.integrityVerdict}
                        </span>
                        <ArrowUpRight className="col-span-1 justify-self-end size-3.5 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-10 text-center text-xs font-mono text-muted-foreground">
                  No OA submissions yet.
                </p>
              )}
            </section>
          )}

          {activeTab === 'cp' && (
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border border border-border rounded-lg overflow-hidden">
              {cpEntries.map((item) => (
                <div key={item.name} className="bg-card p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display font-bold text-foreground">{item.name}</span>
                    <span className="font-mono text-[10px] uppercase text-muted-foreground">
                      {item.handle ? 'Linked' : 'Unlinked'}
                    </span>
                  </div>
                  {item.handle ? (
                    <div className="flex items-baseline justify-between font-mono text-xs">
                      <span className="text-foreground">{item.handle}</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {item.rating ?? 0} {item.meta ? `· ${item.meta}` : ''}
                      </span>
                    </div>
                  ) : (
                    <p className="text-[11px] font-mono text-muted-foreground">No handle linked</p>
                  )}
                </div>
              ))}
            </section>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-6">
              <section className="border border-border rounded-lg bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border">
                  <h2 className="font-display text-sm font-bold text-foreground">
                    Feedback &amp; Bug Reports
                  </h2>
                </div>
                {feedbackItems.length > 0 ? (
                  <ul className="divide-y divide-border">
                    {feedbackItems.map((fb) => (
                      <li key={fb._id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <span className="font-semibold text-foreground block truncate">
                            {fb.title}
                          </span>
                          <span className="font-mono text-[10px] uppercase text-muted-foreground">
                            {fb.type} · {fb.status.replace('_', ' ')} · {rel(fb.createdAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-8 text-center text-xs font-mono text-muted-foreground">
                    No feedback submitted by this candidate.
                  </p>
                )}
              </section>
            </div>
          )}

          {activeTab === 'controls' && (
            <div className="space-y-6">
              {/* Edit Candidate Profile & Verification */}
              <section className="border border-border rounded-lg bg-card overflow-hidden">
                <div className="px-6 py-4 border-b border-border flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-foreground">
                    Profile &amp; Verification
                  </h2>
                  {profileDraft && (
                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                      Unsaved changes
                    </span>
                  )}
                </div>
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className={labelClassName}>Full Name</label>
                      <input
                        value={formValues.name}
                        onChange={(e) => setProfileDraft({ ...formValues, name: e.target.value })}
                        className={fieldClassName}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={labelClassName}>Phone</label>
                      <input
                        value={formValues.phone}
                        onChange={(e) => setProfileDraft({ ...formValues, phone: e.target.value })}
                        className={fieldClassName}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className={labelClassName}>College</label>
                      <input
                        value={formValues.college}
                        onChange={(e) =>
                          setProfileDraft({ ...formValues, college: e.target.value })
                        }
                        className={fieldClassName}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={labelClassName}>AI Credits Quota</label>
                      <input
                        type="number"
                        min={0}
                        value={formValues.aiCreditsQuota}
                        onChange={(e) =>
                          setProfileDraft({
                            ...formValues,
                            aiCreditsQuota: Number(e.target.value),
                          })
                        }
                        className={`${fieldClassName} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className={labelClassName}>Bio</label>
                    <textarea
                      rows={2}
                      value={formValues.bio}
                      onChange={(e) => setProfileDraft({ ...formValues, bio: e.target.value })}
                      className="w-full p-3 rounded-md border border-border bg-surface-sunken/40 text-xs text-foreground focus:outline-none focus:border-emerald-500/70 resize-none"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-border">
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={formValues.emailVerified}
                        onCheckedChange={(v) =>
                          setProfileDraft({ ...formValues, emailVerified: v })
                        }
                      />
                      <span className="text-xs text-foreground font-medium">
                        Email Verified
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => updateProfileMutation.mutate({ resetAiCredits: true })}
                        className="h-9 px-3 rounded-md border border-border text-xs font-medium text-foreground hover:bg-surface-sunken cursor-pointer"
                      >
                        Reset Used Credits
                      </button>
                      <button
                        type="button"
                        disabled={!profileDraft || isPending}
                        onClick={() => updateProfileMutation.mutate(formValues)}
                        className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {updateProfileMutation.isPending ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Check className="size-3.5" />
                        )}
                        <span>Save Profile</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Subscription Management */}
              <section className="border border-border rounded-lg bg-card overflow-hidden">
                <div className="px-6 py-4 border-b border-border flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-foreground">
                    Subscription &amp; Entitlements
                  </h2>
                  <span className="font-mono text-[11px] uppercase text-emerald-600 dark:text-emerald-400">
                    {user.subscription?.plan || 'free'} · {user.subscription?.status || 'inactive'}
                  </span>
                </div>
                <div className="p-6 flex flex-wrap items-end justify-between gap-4">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-1.5">
                      <label className={labelClassName}>Plan</label>
                      <select
                        value={grantPlan}
                        onChange={(e) =>
                          setGrantPlan(e.target.value as 'pro_monthly' | 'pro_annual' | 'oa_pass')
                        }
                        className="h-9 px-3 rounded-md border border-border bg-surface-sunken/40 text-xs text-foreground"
                      >
                        <option value="pro_monthly">Pro Monthly</option>
                        <option value="pro_annual">Pro Annual</option>
                        <option value="oa_pass">OA Pass</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className={labelClassName}>Days</label>
                      <input
                        type="number"
                        min={1}
                        max={3650}
                        value={grantDays}
                        onChange={(e) => setGrantDays(Number(e.target.value))}
                        className="h-9 w-24 px-3 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        subMutation.mutate({
                          action: 'grant',
                          plan: grantPlan,
                          durationDays: grantDays,
                        })
                      }
                      className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Grant Pro
                    </button>
                  </div>

                  {isProActive && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirming('revoke')}
                      className="h-9 px-4 rounded-md border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 text-xs font-semibold cursor-pointer"
                    >
                      Revoke Pro
                    </button>
                  )}
                </div>
              </section>

              {/* Access & Danger Zone */}
              <section className="border border-border rounded-lg bg-card overflow-hidden divide-y divide-border">
                <div className="p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-sm font-semibold text-foreground block">
                      {user.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Toggle administrative access across the platform.
                    </span>
                  </div>
                  {user.role === 'admin' ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirming('demote')}
                      className="h-9 px-4 rounded-md border border-border text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldOff className="size-3.5" /> Demote
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => roleMutation.mutate('admin')}
                      className="h-9 px-4 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Shield className="size-3.5" /> Promote
                    </button>
                  )}
                </div>

                <div className="p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-sm font-semibold text-foreground block">
                      {user.disabled ? 'Enable Account' : 'Disable Account'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Block or restore sign-in without wiping data.
                    </span>
                  </div>
                  {user.disabled ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => disableMutation.mutate(false)}
                      className="h-9 px-4 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle className="size-3.5" /> Enable
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirming('disable')}
                      className="h-9 px-4 rounded-md border border-border text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Ban className="size-3.5" /> Disable
                    </button>
                  )}
                </div>

                <div className="p-6 flex flex-wrap items-center justify-between gap-4 bg-rose-500/[0.04]">
                  <div>
                    <span className="text-sm font-semibold text-rose-500 block">
                      Delete Account Permanently
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Removes user document and all tracked progress. Cannot be undone.
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setConfirming('delete')}
                    className="h-9 px-4 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" /> Delete User
                  </button>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      <ConfirmDialog
        open={confirming === 'revoke'}
        onOpenChange={(open) => !open && setConfirming(null)}
        itemName={`${user.name}'s Pro access`}
        action="revoke"
        confirmLabel="Yes, revoke"
        pending={subMutation.isPending}
        onConfirm={() => subMutation.mutate({ action: 'revoke' })}
      />
      <ConfirmDialog
        open={confirming === 'demote'}
        onOpenChange={(open) => !open && setConfirming(null)}
        itemName={user.name}
        action="demote"
        confirmLabel="Yes, demote"
        pending={roleMutation.isPending}
        onConfirm={() => roleMutation.mutate('user')}
      />
      <ConfirmDialog
        open={confirming === 'disable'}
        onOpenChange={(open) => !open && setConfirming(null)}
        itemName={user.name}
        action="disable"
        confirmLabel="Yes, disable"
        pending={disableMutation.isPending}
        onConfirm={() => disableMutation.mutate(true)}
      />
      <ConfirmDialog
        open={confirming === 'delete'}
        onOpenChange={(open) => !open && setConfirming(null)}
        itemName={user.name}
        action="delete"
        confirmLabel="Yes, delete permanently"
        pending={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
