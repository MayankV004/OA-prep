'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { focusApi, type FocusMilestoneDTO } from '@/lib/api/focus';
import { queryKeys } from '@/lib/query-keys';
import { fieldClassName, labelClassName } from '@/components/ui/form-styles';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import type { MilestoneKind } from '@/models/focusMilestone';

const KIND_META: Record<MilestoneKind, { label: string; unit: string }> = {
  focus_hours: { label: 'Focus Hours', unit: 'hrs' },
  problems_solved: { label: 'DSA Problems Solved', unit: 'solved' },
  review_cards: { label: 'Flashcards Reviewed', unit: 'cards' },
  oa_completed: { label: 'Mock OAs Completed', unit: 'OAs' },
  streak_days: { label: 'Focus Streak', unit: 'days' },
};

export function FocusMilestonesPanel() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<MilestoneKind>('focus_hours');
  const [targetValue, setTargetValue] = useState('20');
  const [deadline, setDeadline] = useState('');
  const [autoVerified, setAutoVerified] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.focus.milestones(),
    queryFn: () => focusApi.listMilestones(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.focus.milestones() });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      focusApi.createMilestone({
        title: title.trim(),
        kind,
        targetValue: Math.max(1, Number(targetValue) || 1),
        autoVerified,
        deadline: deadline || null,
      }),
    onSuccess: () => {
      toast.add('Milestone added', { type: 'success' });
      setTitle('');
      setTargetValue('20');
      setDeadline('');
      setShowForm(false);
      invalidate();
    },
    onError: (err: Error) => toast.add('Could not create milestone', { description: err.message, type: 'error' }),
  });

  const bumpMutation = useMutation({
    mutationFn: ({ m, next }: { m: FocusMilestoneDTO; next: number }) =>
      focusApi.updateMilestone(m._id, { currentValue: next }),
    onSuccess: () => invalidate(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => focusApi.deleteMilestone(id),
    onSuccess: () => {
      toast.add('Milestone deleted', { type: 'success' });
      invalidate();
    },
  });

  const milestones = data?.milestones ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
            Study Milestones
          </h2>
          <p className="text-xs text-muted-foreground">
            Track auto-verified BigO goals or custom personal targets with deadlines.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-9 px-4 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="size-3.5" />
          <span>{showForm ? 'Close' : 'New milestone'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            createMutation.mutate();
          }}
          className="border border-border rounded-lg bg-card p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className={labelClassName}>Goal Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Finish 20 focused hours before finals"
                className={fieldClassName}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelClassName}>Metric</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as MilestoneKind)}
                className={cn(fieldClassName, 'cursor-pointer')}
              >
                {Object.entries(KIND_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={labelClassName}>Target ({KIND_META[kind].unit})</label>
              <input
                type="number"
                min={1}
                required
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className={cn(fieldClassName, 'font-mono tabular-nums')}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1.5">
                <label className={labelClassName}>Deadline (Optional)</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={cn(fieldClassName, 'w-44 font-mono')}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-muted-foreground h-9 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoVerified}
                  onChange={(e) => setAutoVerified(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Auto-track from BigO progress</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="h-9 px-5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {createMutation.isPending ? 'Saving...' : 'Create milestone'}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      ) : milestones.length === 0 ? (
        <div className="py-12 text-center border border-border rounded-lg bg-card/40 text-xs text-muted-foreground">
          No milestones yet. Create one to keep your weekly placement prep accountable.
        </div>
      ) : (
        <div className="border border-border rounded-lg divide-y divide-border bg-card overflow-hidden">
          {milestones.map((m) => {
            const pct = Math.min(100, Math.round((m.currentValue / Math.max(1, m.targetValue)) * 100));
            const done = Boolean(m.completedAt) || pct >= 100;
            const meta = KIND_META[m.kind];
            return (
              <div key={m._id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      {done && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="size-3.5" /> Done
                        </span>
                      )}
                      <span className="text-muted-foreground">{meta.label}</span>
                      <span className="text-border">·</span>
                      <span className="text-muted-foreground">
                        {m.autoVerified ? 'Auto-verified' : 'Manual'}
                      </span>
                      {m.deadline && (
                        <>
                          <span className="text-border">·</span>
                          <span className="text-muted-foreground">
                            Due {format(new Date(m.deadline), 'MMM d, yyyy')}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className={cn('font-display text-base font-bold', done ? 'text-muted-foreground line-through' : 'text-foreground')}>
                      {m.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-foreground">
                      <span className="font-bold">{m.currentValue}</span> / {m.targetValue} {meta.unit}
                    </span>
                    {!m.autoVerified && !done && (
                      <button
                        type="button"
                        onClick={() => bumpMutation.mutate({ m, next: m.currentValue + 1 })}
                        className="h-7 px-2 rounded border border-border text-[11px] font-mono hover:border-emerald-500/40 cursor-pointer"
                      >
                        +1
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(m._id)}
                      aria-label={`Delete milestone ${m.title}`}
                      className="size-7 rounded inline-flex items-center justify-center text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="h-[3px] w-full rounded-full bg-border overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full bg-emerald-500 transition-all duration-300"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
