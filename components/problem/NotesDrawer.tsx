'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { problemsApi } from '@/lib/api/problems';
import { ArrowUpRight, Check, Loader2, NotebookPen, X } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { MarkdownEditor } from '@/components/markdown/Editor';
import { MarkdownView } from '@/components/markdown/View';
import { Problem } from './ProblemRow';
import { cn } from '@/lib/utils';

const DIFF_TEXT_STYLES: Record<string, string> = {
  Easy: 'text-emerald-600 dark:text-emerald-400',
  Medium: 'text-amber-600 dark:text-amber-400',
  Hard: 'text-rose-500',
  easy: 'text-emerald-600 dark:text-emerald-400',
  medium: 'text-amber-600 dark:text-amber-400',
  hard: 'text-rose-500',
};

interface NotesDrawerProps {
  problem: Problem;
  queryKey: unknown[];
  onClose: () => void;
}

export function NotesDrawer({ problem, queryKey, onClose }: NotesDrawerProps) {
  const [notes, setNotes] = useState(problem.notes || problem.userNotes || '');
  const [preview, setPreview] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    let isMounted = true;
    problemsApi
      .getNote(problem._id)
      .then((data) => {
        if (isMounted && data && data.userNotes !== undefined) {
          setNotes(data.userNotes);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [problem._id]);

  const saveMutation = useMutation({
    mutationFn: async (value: string) => {
      return problemsApi.saveNote(problem._id, value);
    },
    onSuccess: (updated) => {
      const newNote = updated.userNotes ?? updated.notes ?? '';
      queryClient.setQueryData(queryKey, (old: Problem[] | undefined) =>
        old?.map((p) => (p._id === problem._id ? { ...p, notes: newNote, userNotes: newNote } : p))
      );
      queryClient.invalidateQueries({ queryKey: ['problems'] });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    },
  });

  const handleChange = useCallback(
    (val: string | undefined) => {
      const newVal = val ?? '';
      setNotes(newVal);
      setSaveStatus('saving');
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        saveMutation.mutate(newVal);
      }, 800);
    },
    [saveMutation]
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const label = problem.name || problem.title || 'this problem';

  return (
    <>
      <div
        aria-hidden
        className="animate-in-fade fixed inset-0 z-40 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Notes for ${label}`}
        className="fixed top-0 right-0 z-50 flex h-full w-full max-w-xl flex-col bg-card border-l border-border shadow-e4"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              Notes
            </span>
            <h2 className="font-display text-sm font-bold tracking-tight text-foreground truncate">
              {problem.name || problem.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span
              className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground"
              aria-live="polite"
            >
              {saveStatus === 'saving' && <Loader2 aria-hidden className="size-3 animate-spin" />}
              {saveStatus === 'saving' && 'Saving…'}
              {saveStatus === 'saved' && (
                <>
                  <Check aria-hidden className="size-3 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Saved</span>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close notes"
              className="size-8 rounded-md border border-border hover:bg-surface-sunken text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        </div>

        {/* Hairline Mode Bar */}
        <div
          className="flex items-center gap-5 px-5 border-b border-border"
          role="group"
          aria-label="Editor mode"
        >
          <button
            type="button"
            aria-pressed={!preview}
            onClick={() => setPreview(false)}
            className={cn(
              'relative py-2.5 text-xs font-medium transition-colors cursor-pointer',
              !preview ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Edit
            {!preview && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500" />}
          </button>
          <button
            type="button"
            aria-pressed={preview}
            onClick={() => setPreview(true)}
            className={cn(
              'relative py-2.5 text-xs font-medium transition-colors cursor-pointer',
              preview ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Preview
            {preview && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500" />}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-5">
          {preview ? (
            notes.trim() ? (
              <MarkdownView content={notes} />
            ) : (
              <EmptyState
                icon={NotebookPen}
                title="No notes yet"
                description="Switch to Edit and jot down the intuition, edge cases, or trick that unlocked this problem."
                action={
                  <button
                    type="button"
                    onClick={() => setPreview(false)}
                    className="h-9 px-4 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-semibold text-foreground transition-colors cursor-pointer"
                  >
                    Start writing
                  </button>
                }
              />
            )
          ) : (
            <MarkdownEditor value={notes} onChange={handleChange} />
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-sunken/25 px-5 py-3 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-3">
            <span className={cn('font-semibold', DIFF_TEXT_STYLES[problem.difficulty])}>
              {problem.difficulty}
            </span>
            {problem.pattern && (
              <span className="text-muted-foreground">{problem.pattern}</span>
            )}
            {problem.platform && (
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                {problem.platform}
              </span>
            )}
          </div>

          <a
            href={problem.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
          >
            <span>Open problem</span>
            <ArrowUpRight className="size-3.5" />
          </a>
        </div>
      </div>
    </>
  );
}
