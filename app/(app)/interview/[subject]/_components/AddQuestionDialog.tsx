'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Check, Loader2 } from 'lucide-react';
import type { QuestionDifficulty } from '@/types/interview';
import type { AddQuestionFormState } from '../_hooks/useInterviewSubject';

interface AddQuestionDialogProps {
  subjectTitle: string;
  form: AddQuestionFormState;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onChangeField: (
    field: keyof Omit<AddQuestionFormState, 'isOpen'>,
    value: string
  ) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

export function AddQuestionDialog({
  subjectTitle,
  form,
  isSaving,
  onOpenChange,
  onChangeField,
  onSubmit,
}: AddQuestionDialogProps) {
  return (
    <Dialog open={form.isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-border space-y-1">
          <DialogTitle className="font-display text-base font-bold tracking-tight">
            Add Custom Interview Question
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Add a question to your {subjectTitle} deck. Markdown is supported for the model answer.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className={labelClassName}>Question Title *</label>
            <input
              type="text"
              required
              value={form.question}
              onChange={(e) => onChangeField('question', e.target.value)}
              placeholder="e.g. Explain how virtual memory and paging work in Linux."
              className={fieldClassName}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className={labelClassName}>Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) =>
                  onChangeField('difficulty', e.target.value as QuestionDifficulty)
                }
                className={`${fieldClassName} cursor-pointer`}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={labelClassName}>Company Tags</label>
              <input
                type="text"
                value={form.companyTags}
                onChange={(e) => onChangeField('companyTags', e.target.value)}
                placeholder="e.g. Google, Amazon"
                className={fieldClassName}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>
              Key Takeaway Bullets (1 per line)
            </label>
            <textarea
              rows={3}
              value={form.keyPoints}
              onChange={(e) => onChangeField('keyPoints', e.target.value)}
              placeholder={'Bullet 1\nBullet 2'}
              className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs font-mono text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>Model Answer (Markdown)</label>
            <textarea
              rows={6}
              value={form.answer}
              onChange={(e) => onChangeField('answer', e.target.value)}
              placeholder="Write clear, structured explanation with key points, trade-offs, and examples..."
              className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs font-mono text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors resize-y leading-relaxed"
            />
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>Topic Tags (Comma-separated)</label>
            <input
              type="text"
              value={form.tags}
              onChange={(e) => onChangeField('tags', e.target.value)}
              placeholder="e.g. Memory, Linux, Paging, Top50"
              className={fieldClassName}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !form.question.trim()}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="size-3.5" />
                  <span>Save Question</span>
                </>
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
