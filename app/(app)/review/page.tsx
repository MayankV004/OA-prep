'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  List,
  RotateCcw,
  Save,
  Search,
  SkipForward,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { MarkdownView } from '@/components/markdown/View';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { relativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

interface ReviewProblemItem {
  kind: 'problem';
  id: string;
  title: string;
  difficulty: string;
  url: string;
  contextLabel: string;
  href: string;
  timesReviewed: number;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  confidence?: string;
  userNotes?: string;
  isDue: boolean;
}

interface ReviewQuestionItem {
  kind: 'question';
  id: string;
  question: string;
  answer: string;
  keyPoints: string[];
  difficulty: string;
  companyTags: string[];
  contextLabel: string;
  href: string;
  status: string;
  confidence: number;
  timesReviewed: number;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  userNotes?: string;
  isDue: boolean;
}

type ReviewItem = ReviewProblemItem | ReviewQuestionItem;

interface ReviewQueueResponse {
  summary: {
    dueNow: number;
    dueProblems: number;
    dueQuestions: number;
    upcomingTotal: number;
    reviewedToday: number;
  };
  due: {
    problems: ReviewProblemItem[];
    questions: ReviewQuestionItem[];
  };
  upcoming: {
    problems: ReviewProblemItem[];
    questions: ReviewQuestionItem[];
  };
}

const DIFF_TONE: Record<string, string> = {
  Easy: 'text-emerald-600 dark:text-emerald-400',
  Medium: 'text-amber-600 dark:text-amber-400',
  Hard: 'text-rose-600 dark:text-rose-400',
};

export default function DailyReviewPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'due' | 'upcoming'>('due');
  const [viewMode, setViewMode] = useState<'list' | 'focus'>('list');
  const [kindFilter, setKindFilter] = useState<'all' | 'problem' | 'question'>('all');
  const [diffFilter, setDiffFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [search, setSearch] = useState('');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [focusIndex, setFocusIndex] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['review', 'queue'],
    queryFn: () => apiFetch<ReviewQueueResponse>('/api/review/queue'),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['review', 'queue'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const rateQuestion = useMutation({
    mutationFn: ({ id, confidence }: { id: string; confidence: 1 | 2 | 3 | 4 }) =>
      apiFetch(`/api/questions/${encodeURIComponent(id)}/progress`, {
        method: 'POST',
        json: { confidence },
      }),
    onSuccess: (_, vars) => {
      const label = { 1: '1 day', 2: '3 days', 3: '7 days', 4: '21 days' }[vars.confidence];
      toast.add(`Scheduled in ${label}`, { type: 'success' });
      invalidateAll();
    },
    onError: (err: Error) =>
      toast.add('Could not save review', { description: err.message, type: 'error' }),
  });

  const snoozeQuestion = useMutation({
    mutationFn: ({ id, days = 1 }: { id: string; days?: number }) =>
      apiFetch(`/api/questions/${encodeURIComponent(id)}/progress`, {
        method: 'POST',
        json: { snoozeDays: days },
      }),
    onSuccess: () => {
      toast.add('Snoozed to tomorrow', { type: 'success' });
      invalidateAll();
    },
    onError: (err: Error) =>
      toast.add('Could not snooze card', { description: err.message, type: 'error' }),
  });

  const removeQuestion = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/questions/${encodeURIComponent(id)}/progress`, {
        method: 'POST',
        json: { removeFromReview: true },
      }),
    onSuccess: () => {
      toast.add('Removed from review queue', { type: 'success' });
      invalidateAll();
    },
    onError: (err: Error) =>
      toast.add('Could not remove card', { description: err.message, type: 'error' }),
  });

  const rateProblem = useMutation({
    mutationFn: ({
      problemId,
      confidence,
    }: {
      problemId: string;
      confidence: 'struggled' | 'good' | 'mastered';
    }) =>
      apiFetch('/api/problems/revision', {
        method: 'POST',
        json: { problemId, action: 'mark_revised', confidence },
      }),
    onSuccess: (_, vars) => {
      const label = { struggled: '2 days', good: '7 days', mastered: '30 days' }[vars.confidence];
      toast.add(`Problem scheduled in ${label}`, { type: 'success' });
      invalidateAll();
    },
    onError: (err: Error) =>
      toast.add('Could not save review', { description: err.message, type: 'error' }),
  });

  const snoozeProblem = useMutation({
    mutationFn: ({ problemId, days = 1 }: { problemId: string; days?: number }) =>
      apiFetch('/api/problems/revision', {
        method: 'POST',
        json: { problemId, action: 'snooze', snoozeDays: days },
      }),
    onSuccess: () => {
      toast.add('Problem snoozed to tomorrow', { type: 'success' });
      invalidateAll();
    },
    onError: (err: Error) =>
      toast.add('Could not snooze problem', { description: err.message, type: 'error' }),
  });

  const removeProblem = useMutation({
    mutationFn: (problemId: string) =>
      apiFetch('/api/problems/revision', {
        method: 'POST',
        json: { problemId, revision: false },
      }),
    onSuccess: () => {
      toast.add('Removed from review queue', { type: 'success' });
      invalidateAll();
    },
    onError: (err: Error) =>
      toast.add('Could not remove problem', { description: err.message, type: 'error' }),
  });

  const saveNote = useMutation({
    mutationFn: (item: ReviewItem) => {
      const key = `${item.kind}:${item.id}`;
      const text = noteDrafts[key] ?? item.userNotes ?? '';
      return item.kind === 'problem'
        ? apiFetch('/api/problems/notes', {
            method: 'PUT',
            json: { problemId: item.id, userNotes: text },
          })
        : apiFetch(`/api/questions/${encodeURIComponent(item.id)}/progress`, {
            method: 'POST',
            json: { userNotes: text },
          });
    },
    onSuccess: () => {
      toast.add('Note saved', { type: 'success' });
      queryClient.invalidateQueries({ queryKey: ['review', 'queue'] });
    },
    onError: (err: Error) =>
      toast.add('Could not save note', { description: err.message, type: 'error' }),
  });

  const bucket = tab === 'due' ? data?.due : data?.upcoming;
  const summary = data?.summary;

  const filteredItems = useMemo<ReviewItem[]>(() => {
    const rawProblems = bucket?.problems ?? [];
    const rawQuestions = bucket?.questions ?? [];
    const q = search.trim().toLowerCase();

    const probs = rawProblems.filter((p) => {
      if (kindFilter === 'question') return false;
      if (diffFilter !== 'All' && p.difficulty !== diffFilter) return false;
      if (q && !`${p.title} ${p.contextLabel}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const qs = rawQuestions.filter((item) => {
      if (kindFilter === 'problem') return false;
      if (diffFilter !== 'All' && item.difficulty !== diffFilter) return false;
      if (q && !`${item.question} ${item.contextLabel} ${(item.companyTags || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...probs, ...qs];
  }, [bucket, kindFilter, diffFilter, search]);

  const problems = filteredItems.filter((i): i is ReviewProblemItem => i.kind === 'problem');
  const questions = filteredItems.filter((i): i is ReviewQuestionItem => i.kind === 'question');
  const activeFocusItem = filteredItems.length > 0 ? filteredItems[focusIndex % filteredItems.length] : null;
  const isMutating =
    rateQuestion.isPending ||
    snoozeQuestion.isPending ||
    removeQuestion.isPending ||
    rateProblem.isPending ||
    snoozeProblem.isPending ||
    removeProblem.isPending;

  const toggleNotes = (item: ReviewItem) => {
    const key = `${item.kind}:${item.id}`;
    setNoteDrafts((prev) => (key in prev ? prev : { ...prev, [key]: item.userNotes ?? '' }));
    setOpenNotes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Keyboard shortcuts for Focus mode
  useEffect(() => {
    if (viewMode !== 'focus' || !activeFocusItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusIndex((i) => i + 1);
      } else if (e.key === ' ' && activeFocusItem.kind === 'question') {
        e.preventDefault();
        setRevealed((prev) => ({ ...prev, [activeFocusItem.id]: !prev[activeFocusItem.id] }));
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (activeFocusItem.kind === 'problem') snoozeProblem.mutate({ problemId: activeFocusItem.id });
        else snoozeQuestion.mutate({ id: activeFocusItem.id });
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        if (activeFocusItem.kind === 'problem') removeProblem.mutate(activeFocusItem.id);
        else removeQuestion.mutate(activeFocusItem.id);
      } else if (activeFocusItem.kind === 'problem') {
        if (e.key === '1') rateProblem.mutate({ problemId: activeFocusItem.id, confidence: 'struggled' });
        if (e.key === '2') rateProblem.mutate({ problemId: activeFocusItem.id, confidence: 'good' });
        if (e.key === '3') rateProblem.mutate({ problemId: activeFocusItem.id, confidence: 'mastered' });
      } else if (revealed[activeFocusItem.id]) {
        if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
          rateQuestion.mutate({
            id: activeFocusItem.id,
            confidence: Number(e.key) as 1 | 2 | 3 | 4,
          });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    activeFocusItem,
    revealed,
    rateProblem,
    rateQuestion,
    snoozeProblem,
    snoozeQuestion,
    removeProblem,
    removeQuestion,
  ]);

  const renderNotesPanel = (item: ReviewItem) => {
    const key = `${item.kind}:${item.id}`;
    if (!openNotes[key]) return null;
    return (
      <div className="pt-3 border-t border-border/60 space-y-2">
        <textarea
          rows={3}
          value={noteDrafts[key] ?? item.userNotes ?? ''}
          onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
          placeholder="Add recall cues, key edge cases, or mistakes to avoid..."
          className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs font-mono text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 resize-y"
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={saveNote.isPending}
            onClick={() => saveNote.mutate(item)}
            className="h-7 px-3 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="size-3" />
            <span>Save note</span>
          </button>
        </div>
      </div>
    );
  };

  const renderUtilityActions = (item: ReviewItem) => {
    const key = `${item.kind}:${item.id}`;
    const hasNote = Boolean(item.userNotes?.trim());
    return (
      <div className="inline-flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => toggleNotes(item)}
          title={hasNote ? 'View/edit note' : 'Add note'}
          aria-label={hasNote ? 'View or edit note' : 'Add note'}
          className={cn(
            'size-8 rounded-md inline-flex items-center justify-center border border-transparent transition-colors cursor-pointer',
            openNotes[key] || hasNote
              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
              : 'text-muted-foreground hover:text-foreground hover:bg-surface-sunken'
          )}
        >
          <StickyNote className="size-3.5" />
        </button>

        {item.isDue && (
          <button
            type="button"
            disabled={isMutating}
            onClick={() =>
              item.kind === 'problem'
                ? snoozeProblem.mutate({ problemId: item.id })
                : snoozeQuestion.mutate({ id: item.id })
            }
            title="Snooze to tomorrow (S)"
            aria-label="Snooze to tomorrow"
            className="size-8 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Clock className="size-3.5" />
          </button>
        )}

        <button
          type="button"
          disabled={isMutating}
          onClick={() =>
            item.kind === 'problem'
              ? removeProblem.mutate(item.id)
              : removeQuestion.mutate(item.id)
          }
          title="Remove from review queue (R)"
          aria-label="Remove from review queue"
          className="size-8 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    );
  };

  const renderProblemCard = (p: ReviewProblemItem, focus = false) => (
    <article
      key={p.id}
      className={cn(
        'p-4 sm:p-5 space-y-3',
        focus && 'border border-border rounded-lg bg-card p-6 sm:p-8 space-y-5'
      )}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className={cn('font-semibold', DIFF_TONE[p.difficulty] || 'text-muted-foreground')}>
              {p.difficulty}
            </span>
            <span className="text-border">·</span>
            <span className="text-muted-foreground truncate">{p.contextLabel}</span>
            {p.timesReviewed > 0 && (
              <>
                <span className="text-border">·</span>
                <span className="text-muted-foreground tabular-nums">{p.timesReviewed}x revised</span>
              </>
            )}
            {p.nextReviewAt && (
              <>
                <span className="text-border">·</span>
                <span className="text-muted-foreground">
                  {p.isDue ? 'Due ' : 'Next '}
                  {relativeTime(p.nextReviewAt)}
                </span>
              </>
            )}
          </div>
          <Link
            href={p.url || p.href}
            target={p.url ? '_blank' : undefined}
            rel={p.url ? 'noreferrer' : undefined}
            className={cn(
              'font-display font-bold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center gap-1 transition-colors',
              focus ? 'text-xl sm:text-2xl' : 'text-base'
            )}
          >
            <span className="truncate">{p.title}</span>
            <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {([
            { id: 'struggled', label: 'Struggled · 2d' },
            { id: 'good', label: 'Good · 7d' },
            { id: 'mastered', label: 'Mastered · 30d' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={isMutating}
              onClick={() => rateProblem.mutate({ problemId: p.id, confidence: opt.id })}
              className={cn(
                'h-8 px-3 rounded-md border text-[11px] font-mono font-medium transition-colors cursor-pointer disabled:opacity-50',
                opt.id === 'mastered'
                  ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                  : opt.id === 'struggled'
                    ? 'border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                    : 'border-border text-foreground hover:bg-surface-sunken'
              )}
            >
              {opt.label}
            </button>
          ))}
          {renderUtilityActions(p)}
        </div>
      </div>
      {renderNotesPanel(p)}
    </article>
  );

  const renderQuestionCard = (q: ReviewQuestionItem, focus = false) => {
    const isOpen = Boolean(revealed[q.id]);
    return (
      <article
        key={q.id}
        className={cn(
          'border border-border rounded-lg bg-card overflow-hidden',
          focus && 'p-2 sm:p-3'
        )}
      >
        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn('font-semibold', DIFF_TONE[q.difficulty] || 'text-muted-foreground')}>
                {q.difficulty}
              </span>
              <span className="text-border">·</span>
              <Link href={q.href} className="hover:text-foreground transition-colors">
                {q.contextLabel}
              </Link>
              {q.timesReviewed > 0 && (
                <>
                  <span className="text-border">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <RotateCcw className="size-3" /> {q.timesReviewed}x
                  </span>
                </>
              )}
              {q.nextReviewAt && (
                <>
                  <span className="text-border">·</span>
                  <span>
                    {q.isDue ? 'Due ' : 'Next '}
                    {relativeTime(q.nextReviewAt)}
                  </span>
                </>
              )}
            </div>
            {renderUtilityActions(q)}
          </div>

          <h3 className={cn('font-display font-bold text-foreground leading-snug', focus ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg')}>
            {q.question}
          </h3>

          {!isOpen ? (
            <button
              type="button"
              onClick={() => setRevealed((prev) => ({ ...prev, [q.id]: true }))}
              className="h-9 px-4 rounded-md border border-border hover:border-emerald-500/40 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Eye className="size-3.5" />
              <span>Reveal answer</span>
            </button>
          ) : (
            <div className="space-y-4 pt-3 border-t border-border/70">
              {q.keyPoints.length > 0 && (
                <ul className="list-disc pl-5 space-y-1 text-xs text-foreground/90">
                  {q.keyPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}
              {q.answer && (
                <div className="text-xs sm:text-sm text-foreground/90">
                  <MarkdownView content={q.answer} />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {([
                  { val: 1, label: 'Again · 1d' },
                  { val: 2, label: 'Hard · 3d' },
                  { val: 3, label: 'Good · 7d' },
                  { val: 4, label: 'Easy · 21d' },
                ] as const).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    disabled={isMutating}
                    onClick={() => rateQuestion.mutate({ id: q.id, confidence: opt.val })}
                    className={cn(
                      'h-8 px-3 rounded-md border text-[11px] font-mono font-medium transition-colors cursor-pointer disabled:opacity-50',
                      opt.val === 4
                        ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                        : opt.val === 1
                          ? 'border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                          : 'border-border text-foreground hover:bg-surface-sunken'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {renderNotesPanel(q)}
        </div>
      </article>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-foreground">
            Daily Review
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
            Spaced-repetition queue across bookmarked DSA problems and interview flashcards. Rate recall, snooze to tomorrow, keep notes, or remove items anytime.
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-border font-mono shrink-0">
          <div className="pr-5">
            <span className="block text-[10px] text-muted-foreground">Due now</span>
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary?.dueNow ?? 0}
            </span>
          </div>
          <div className="px-5">
            <span className="block text-[10px] text-muted-foreground">Reviewed today</span>
            <span className="text-2xl font-bold text-foreground tabular-nums">
              {summary?.reviewedToday ?? 0}
            </span>
          </div>
          <div className="pl-5">
            <span className="block text-[10px] text-muted-foreground">Upcoming</span>
            <span className="text-2xl font-bold text-foreground tabular-nums">
              {summary?.upcomingTotal ?? 0}
            </span>
          </div>
        </div>
      </header>

      {/* Tabs + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70">
        <div className="flex items-center gap-6">
          {[
            { id: 'due' as const, label: `Due today (${summary?.dueNow ?? 0})` },
            { id: 'upcoming' as const, label: `Upcoming (${summary?.upcomingTotal ?? 0})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setFocusIndex(0);
              }}
              className={cn(
                'relative py-3 text-sm font-medium transition-colors cursor-pointer outline-none',
                tab === item.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
              {tab === item.id && <span className="absolute bottom-0 inset-x-0 h-[2px] bg-emerald-500" />}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-md border border-border p-0.5 mb-2 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'h-7 px-2.5 rounded inline-flex items-center gap-1.5 transition-colors cursor-pointer',
              viewMode === 'list' ? 'bg-muted text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <List className="size-3.5" />
            <span>List</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('focus');
              setFocusIndex(0);
            }}
            className={cn(
              'h-7 px-2.5 rounded inline-flex items-center gap-1.5 transition-colors cursor-pointer',
              viewMode === 'focus' ? 'bg-emerald-500 text-black font-semibold' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Layers className="size-3.5" />
            <span>Focus drill</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-border p-0.5 text-[11px] font-mono">
            {([
              { id: 'all', label: 'All' },
              { id: 'problem', label: 'Problems' },
              { id: 'question', label: 'Flashcards' },
            ] as const).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => {
                  setKindFilter(k.id);
                  setFocusIndex(0);
                }}
                className={cn(
                  'px-2.5 py-1 rounded transition-colors cursor-pointer',
                  kindFilter === k.id ? 'bg-muted text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {k.label}
              </button>
            ))}
          </div>

          <select
            value={diffFilter}
            onChange={(e) => {
              setDiffFilter(e.target.value as 'All' | 'Easy' | 'Medium' | 'Hard');
              setFocusIndex(0);
            }}
            aria-label="Filter by difficulty"
            className="h-8 px-2.5 rounded-md border border-border bg-surface-sunken/40 text-xs font-mono text-foreground outline-none focus:border-emerald-500/60 cursor-pointer"
          >
            <option value="All">All difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setFocusIndex(0);
            }}
            placeholder="Search queue..."
            className="w-full h-8 pl-8 pr-8 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-emerald-500/60"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-16 text-center space-y-3 border border-border rounded-lg bg-card/40">
          <CheckCircle2 className="size-8 mx-auto text-emerald-500" />
          <h2 className="font-display text-lg font-bold text-foreground">
            {search || kindFilter !== 'all' || diffFilter !== 'All'
              ? 'No matching review items'
              : tab === 'due'
                ? 'Queue cleared for today'
                : 'No upcoming reviews scheduled'}
          </h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {search || kindFilter !== 'all' || diffFilter !== 'All'
              ? 'Try clearing your search or filters.'
              : 'Bookmark problems for revision in Pattern DSA or rate interview flashcards to build your spaced-repetition schedule.'}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            {(search || kindFilter !== 'all' || diffFilter !== 'All') ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setKindFilter('all');
                  setDiffFilter('All');
                }}
                className="h-9 px-4 rounded-md border border-border text-xs font-semibold text-foreground hover:border-emerald-500/40 cursor-pointer"
              >
                Reset filters
              </button>
            ) : (
              <>
                <Link
                  href="/dsa"
                  className="h-9 px-4 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Browse DSA</span>
                </Link>
                <Link
                  href="/interview"
                  className="h-9 px-4 rounded-md border border-border hover:border-emerald-500/40 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Interview Q&amp;A</span>
                </Link>
              </>
            )}
          </div>
        </div>
      ) : viewMode === 'focus' && activeFocusItem ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span className="tabular-nums">
              Card {(focusIndex % filteredItems.length) + 1} of {filteredItems.length}
            </span>
            <button
              type="button"
              onClick={() => setFocusIndex((i) => i + 1)}
              className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
            >
              <span>Skip</span>
              <SkipForward className="size-3.5" />
            </button>
          </div>

          <div className="h-[2px] w-full bg-border overflow-hidden">
            <div
              style={{ width: `${Math.round((((focusIndex % filteredItems.length) + 1) / filteredItems.length) * 100)}%` }}
              className="h-full bg-emerald-500 transition-all duration-300"
            />
          </div>

          {activeFocusItem.kind === 'problem'
            ? renderProblemCard(activeFocusItem, true)
            : renderQuestionCard(activeFocusItem, true)}

          <p className="text-[11px] font-mono text-muted-foreground text-center">
            Keys: <kbd className="px-1.5 py-0.5 rounded bg-muted">Space</kbd> reveal ·{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-muted">1–4</kbd> rate ·{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-muted">S</kbd> snooze ·{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-muted">R</kbd> remove ·{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-muted">→</kbd> skip
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {problems.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                DSA Revision Problems ({problems.length})
              </h2>
              <div className="border border-border rounded-lg divide-y divide-border bg-card overflow-hidden">
                {problems.map((p) => renderProblemCard(p))}
              </div>
            </section>
          )}

          {questions.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Interview Flashcards ({questions.length})
              </h2>
              <div className="space-y-3">
                {questions.map((q) => renderQuestionCard(q))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
