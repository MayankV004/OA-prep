'use client';

import { useState, useCallback, useRef, useMemo, memo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Save,
  Sparkles,
  Star,
  StickyNote,
} from 'lucide-react';
import { toast } from 'sonner';

import { MarkdownView } from '@/components/markdown/View';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/hooks/useSubscription';
import { ProBadge } from '@/components/pricing/ProBadge';
import { ApiError } from '@/lib/api/client';
import { problemsApi } from '@/lib/api/problems';

interface Problem {
  _id: string;
  name: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  platform: string;
  link: string;
  priority?: string;
  company_tags?: string[];
}

interface PracticePageClientProps {
  problems: Problem[];
  patternTitle: string;
  variationTitle: string;
}

const DIFF_TEXT = {
  Easy: 'text-emerald-600 dark:text-emerald-400',
  Medium: 'text-amber-600 dark:text-amber-400',
  Hard: 'text-rose-600 dark:text-rose-400',
} as const;

const ProblemRow = memo(function ProblemRow({
  problem,
  index,
  completed,
  revision,
  userNotes,
  patternTitle,
  onToggleComplete,
  onToggleRevision,
  onMarkRevised,
  onSaveNotes,
}: {
  problem: Problem;
  index: number;
  completed: boolean;
  revision: boolean;
  userNotes: string;
  patternTitle: string;
  onToggleComplete: (id: string, val: boolean) => void;
  onToggleRevision: (id: string, val: boolean) => void;
  onMarkRevised?: (id: string) => void;
  onSaveNotes: (id: string, notes: string) => Promise<void>;
}) {
  const router = useRouter();
  const [notesOpen, setNotesOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState(userNotes);
  const [saving, setSaving] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { isPro } = useSubscription();

  const handleGenerateAiNotes = async () => {
    if (!isPro) {
      toast.error('AI Revision Notes are exclusive to BigO Pro members.', {
        description: 'Upgrade to unlock instant multi-language revision notes and edge-case cards.',
        action: {
          label: 'Upgrade to Pro',
          onClick: () => router.push('/pricing'),
        },
      });
      return;
    }

    setGeneratingAi(true);
    try {
      const data = await problemsApi.generateAiNotes({
        problemId: problem._id,
        problemTitle: problem.name,
        patternTitle,
        difficulty: problem.difficulty,
        existingNotes: draft || userNotes,
      });
      if (data.notes) {
        setDraft(data.notes);
        setEditMode(true);
        toast.success('AI notes generated — click Save to keep.');
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        toast.error(err.message || 'Pro subscription required to generate AI notes.', {
          action: {
            label: 'Upgrade to Pro',
            onClick: () => router.push('/pricing'),
          },
        });
        return;
      }
      toast.error('Could not generate AI notes. Please try again.');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveNotes(problem._id, draft);
      setEditMode(false);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenNotes = () => {
    if (!notesOpen) {
      setDraft(userNotes);
    }
    setNotesOpen((o) => !o);
  };

  return (
    <li className={cn('group transition-colors', notesOpen ? 'bg-surface-sunken/30' : 'hover:bg-surface-sunken/25')}>
      <div className="flex items-center gap-3 py-3.5 px-1 sm:px-2">
        {/* Index */}
        <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground/70">
          {String(index + 1).padStart(2, '0')}
        </span>

        {/* Completion toggle (emerald hairline) */}
        <button
          type="button"
          onClick={() => onToggleComplete(problem._id, !completed)}
          aria-pressed={completed}
          aria-label={`Mark ${problem.name} as ${completed ? 'incomplete' : 'complete'}`}
          className="grid size-7 shrink-0 place-items-center rounded-full outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500/50"
        >
          <span
            aria-hidden
            className={cn(
              'grid size-5 place-items-center rounded-full border transition-colors',
              completed
                ? 'border-emerald-500 bg-emerald-500 text-black'
                : 'border-border text-transparent group-hover:border-emerald-500/60'
            )}
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
        </button>

        {/* Name + meta */}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
          <Link
            href={problem.link || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'group/link inline-flex min-w-0 items-center gap-1.5 text-sm font-medium transition-colors',
              completed
                ? 'text-muted-foreground line-through decoration-muted-foreground/40'
                : 'text-foreground hover:text-emerald-600 dark:hover:text-emerald-400'
            )}
          >
            <span className="truncate">{problem.name}</span>
            <ArrowUpRight
              aria-hidden
              className="size-3.5 shrink-0 opacity-0 group-hover/link:opacity-100 text-emerald-500 transition-opacity"
            />
          </Link>

          <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
            {problem.platform && <span>{problem.platform}</span>}
            {problem.company_tags && problem.company_tags.length > 0 && (
              <span className="hidden md:inline truncate max-w-[180px] text-muted-foreground/70">
                · {problem.company_tags.slice(0, 2).join(', ')}
              </span>
            )}
          </div>
        </div>

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span
            className={cn(
              'font-mono text-[11px] font-semibold w-14 text-right',
              DIFF_TEXT[problem.difficulty] || 'text-muted-foreground'
            )}
          >
            {problem.difficulty}
          </span>

          <button
            type="button"
            onClick={() => onToggleRevision(problem._id, !revision)}
            aria-pressed={revision}
            aria-label={revision ? 'Remove from revision' : 'Mark for revision'}
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-sunken transition-colors cursor-pointer"
          >
            <Star
              className={cn(
                'size-4 transition-colors',
                revision
                  ? 'fill-amber-500 text-amber-500'
                  : 'fill-transparent group-hover:text-amber-500/70'
              )}
            />
          </button>

          {revision && (
            <button
              type="button"
              onClick={() => onMarkRevised?.(problem._id)}
              title="Mark problem as revised (reschedules next interval)"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-amber-500/40 px-2.5 py-1 text-[11px] font-mono text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="size-3" />
              <span>Revised</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenNotes}
            aria-expanded={notesOpen}
            aria-label="Toggle notes"
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-md transition-colors cursor-pointer',
              notesOpen
                ? 'bg-surface-sunken text-emerald-600 dark:text-emerald-400'
                : userNotes
                  ? 'text-emerald-600 dark:text-emerald-400 hover:bg-surface-sunken'
                  : 'text-muted-foreground hover:bg-surface-sunken hover:text-foreground'
            )}
          >
            <StickyNote className="size-4" />
          </button>
        </div>
      </div>

      {/* Expandable notes panel */}
      {notesOpen && (
        <div className="border-t border-border/60 px-2 sm:pl-16 sm:pr-4 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-muted-foreground">Notes</span>
              <button
                type="button"
                onClick={handleGenerateAiNotes}
                disabled={generatingAi}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[11px] font-mono text-foreground hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {generatingAi ? (
                  <>
                    <Loader2 className="size-3 animate-spin text-emerald-500" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-3 text-emerald-500" />
                    <span>{draft || userNotes ? 'Refine with AI' : 'Generate AI notes'}</span>
                    {!isPro && <ProBadge size="sm" className="ml-0.5" />}
                  </>
                )}
              </button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-md border border-border overflow-hidden text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 transition-colors cursor-pointer',
                  !editMode ? 'bg-surface-sunken text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Eye className="size-3" /> Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditMode(true);
                  setTimeout(() => textareaRef.current?.focus(), 50);
                }}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 transition-colors cursor-pointer',
                  editMode ? 'bg-surface-sunken text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Pencil className="size-3" /> Edit
              </button>
            </div>
          </div>

          {editMode ? (
            <div className="space-y-2.5">
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write notes in Markdown…&#10;&#10;**Key insight:** ...&#10;&#10;```java&#10;// Template&#10;```"
                className="min-h-[140px] w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/60 font-mono leading-relaxed"
                spellCheck={false}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditMode(false);
                    setDraft(userNotes);
                  }}
                  className="h-8 px-3 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {saving ? <Loader2 className="size-3 animate-spin" /> : <Save className="size-3" />}
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                'min-h-[56px] rounded-lg border border-dashed border-border px-4 py-3',
                !userNotes && 'flex items-center justify-center cursor-pointer hover:border-emerald-500/40 transition-colors'
              )}
              {...(!userNotes
                ? {
                    onClick: () => setEditMode(true),
                    role: 'button',
                    tabIndex: 0,
                    onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && setEditMode(true),
                  }
                : {})}
            >
              {userNotes ? (
                <MarkdownView content={userNotes} fontSize="compact" />
              ) : (
                <span className="text-xs font-mono text-muted-foreground">
                  Click to add notes in Markdown
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
});

export default function PracticePageClient({
  problems,
  patternTitle,
  variationTitle,
}: PracticePageClientProps) {
  const queryClient = useQueryClient();
  const progressKey = useMemo(() => ['problems', 'practice-progress', variationTitle], [variationTitle]);

  const { data: progressData = {} } = useQuery<
    Record<string, { completed: boolean; revision: boolean; userNotes: string }>
  >({
    queryKey: progressKey,
    queryFn: async () => {
      const ids = problems.map((p) => p._id).join(',');
      if (!ids) return {};
      const [completedIds, revisionIds, notesMap] = await Promise.all([
        problemsApi.getCompletedIds('pattern').catch(() => [] as string[]),
        problemsApi.getRevisionIds().catch(() => [] as string[]),
        problemsApi.getAllNotes().catch(() => ({} as Record<string, string>)),
      ]);

      const result: Record<string, { completed: boolean; revision: boolean; userNotes: string }> = {};
      for (const p of problems) {
        result[p._id] = {
          completed: completedIds.includes(p._id),
          revision: revisionIds.includes(p._id),
          userNotes: notesMap[p._id] || '',
        };
      }
      return result;
    },
  });

  const completeMutation = useMutation({
    mutationFn: async ({ problemId, completed }: { problemId: string; completed: boolean }) => {
      await problemsApi.toggleProgress(problemId, completed);
    },
    onMutate: ({ problemId, completed }) => {
      queryClient.setQueryData<
        Record<string, { completed?: boolean; revision?: boolean; userNotes?: string }>
      >(progressKey, (old = {}) => ({
        ...old,
        [problemId]: { ...old[problemId], completed },
      }));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['problems'] });
      queryClient.invalidateQueries({ queryKey: ['variationProgress'] });
      queryClient.invalidateQueries({ queryKey: ['patternProgress'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });

  const revisionMutation = useMutation({
    mutationFn: async ({ problemId, revision }: { problemId: string; revision: boolean }) => {
      await problemsApi.updateRevision({ problemId, revision });
    },
    onMutate: ({ problemId, revision }) => {
      queryClient.setQueryData<
        Record<string, { completed?: boolean; revision?: boolean; userNotes?: string }>
      >(progressKey, (old = {}) => ({
        ...old,
        [problemId]: { ...old[problemId], revision },
      }));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: progressKey });
    },
  });

  const markRevisedMutation = useMutation({
    mutationFn: async (problemId: string) => {
      return problemsApi.updateRevision({ problemId, action: 'mark_revised' });
    },
    onSuccess: () => {
      toast.success('Marked as revised — next review scheduled.');
      queryClient.invalidateQueries({ queryKey: progressKey });
    },
    onError: () => {
      toast.error('Failed to mark problem as revised');
    },
  });

  const saveNotes = useCallback(
    async (problemId: string, userNotes: string) => {
      await problemsApi.saveNote(problemId, userNotes);
      queryClient.setQueryData<
        Record<string, { completed?: boolean; revision?: boolean; userNotes?: string }>
      >(progressKey, (old = {}) => ({
        ...old,
        [problemId]: { ...old[problemId], userNotes },
      }));
    },
    [queryClient, progressKey]
  );

  const handleToggleComplete = useCallback(
    (id: string, val: boolean) => completeMutation.mutate({ problemId: id, completed: val }),
    [completeMutation]
  );

  const handleToggleRevision = useCallback(
    (id: string, val: boolean) => revisionMutation.mutate({ problemId: id, revision: val }),
    [revisionMutation]
  );

  const handleMarkRevised = useCallback(
    (id: string) => markRevisedMutation.mutate(id),
    [markRevisedMutation]
  );

  type FilterType = 'all' | 'unsolved' | 'solved' | 'revision';
  const [filter, setFilter] = useState<FilterType>('all');

  const completedCount = problems.filter((p) => progressData[p._id]?.completed).length;
  const revisionCount = problems.filter((p) => progressData[p._id]?.revision).length;
  const progressPct = problems.length > 0 ? Math.round((completedCount / problems.length) * 100) : 0;
  const ringRadius = 19;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (progressPct / 100) * ringCirc;

  const filteredProblems = problems.filter((p) => {
    const isCompleted = progressData[p._id]?.completed ?? false;
    const isRevision = progressData[p._id]?.revision ?? false;
    if (filter === 'solved') return isCompleted;
    if (filter === 'unsolved') return !isCompleted;
    if (filter === 'revision') return isRevision;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Hairline progress band with emerald ring & bar */}
      <div className="pb-6 border-b border-border grid grid-cols-1 sm:grid-cols-12 gap-6 items-end">
        <div className="sm:col-span-6 flex items-center gap-5">
          <span
            className="relative inline-flex shrink-0 items-center justify-center size-11"
            aria-label={`${progressPct}% solved`}
          >
            <svg width="44" height="44" className="-rotate-90" aria-hidden="true">
              <circle
                cx="22"
                cy="22"
                r={ringRadius}
                fill="none"
                strokeWidth="3"
                className="stroke-emerald-500/15 dark:stroke-emerald-500/20"
              />
              <circle
                cx="22"
                cy="22"
                r={ringRadius}
                fill="none"
                strokeWidth="3"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
                className="stroke-emerald-500 transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <span className="absolute font-mono text-[10px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {progressPct === 100 ? '✓' : `${progressPct}%`}
            </span>
          </span>

          <div>
            <span className="text-[11px] font-mono text-muted-foreground block">Solved</span>
            <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-foreground">
              <span className="text-emerald-600 dark:text-emerald-400">{completedCount}</span>
              <span className="text-base font-mono font-normal text-muted-foreground">
                {' '}
                / {problems.length}
              </span>
            </span>
          </div>
          <div className="border-l border-border pl-5">
            <span className="text-[11px] font-mono text-muted-foreground block">Revision</span>
            <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-foreground">
              {revisionCount}
            </span>
          </div>
        </div>

        <div className="sm:col-span-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>Progress</span>
            <span className="tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
              {progressPct}%
            </span>
          </div>
          <div className="h-[3px] w-full rounded-full bg-emerald-500/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>
      </div>

      {/* Underline filter tabs */}
      <div className="flex items-center gap-6 border-b border-border overflow-x-auto" role="tablist" aria-label="Problem filters">
        {(
          [
            { id: 'all', label: `All (${problems.length})` },
            { id: 'unsolved', label: `Unsolved (${problems.length - completedCount})` },
            { id: 'solved', label: `Solved (${completedCount})` },
            { id: 'revision', label: `Revision (${revisionCount})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={cn(
                'relative pb-3 text-xs font-mono whitespace-nowrap transition-colors cursor-pointer',
                active ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
              {active && (
                <motion.span
                  layoutId="practice-filter-rule"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-emerald-500"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Problems hairline ledger */}
      {filteredProblems.length === 0 ? (
        <div className="py-14 border-b border-border space-y-1">
          <p className="text-sm font-semibold text-foreground">
            {filter === 'revision'
              ? 'No problems queued for revision'
              : filter === 'unsolved'
                ? 'All problems completed'
                : 'No problems found'}
          </p>
          <p className="text-xs text-muted-foreground">
            {filter === 'revision'
              ? 'Star any problem to add it to your revision queue.'
              : 'Problems for this variation have not been added yet.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/60 border-b border-border">
          {filteredProblems.map((p, i) => (
            <ProblemRow
              key={p._id}
              problem={p}
              index={i}
              patternTitle={patternTitle}
              completed={progressData[p._id]?.completed ?? false}
              revision={progressData[p._id]?.revision ?? false}
              userNotes={progressData[p._id]?.userNotes ?? ''}
              onToggleComplete={handleToggleComplete}
              onToggleRevision={handleToggleRevision}
              onMarkRevised={handleMarkRevised}
              onSaveNotes={saveNotes}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
