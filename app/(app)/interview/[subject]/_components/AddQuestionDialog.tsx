'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
      <DialogContent className="sm:max-w-xl bg-card border border-border/50 text-foreground p-6 rounded-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={onSubmit} className="space-y-5">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold">
              Add Custom Interview Question
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Add a new question to your {subjectTitle} deck. Markdown formatting is supported for
              the answer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Question Title *</label>
              <input
                type="text"
                required
                value={form.question}
                onChange={(e) => onChangeField('question', e.target.value)}
                placeholder="e.g. Explain how virtual memory and paging work in Linux."
                className="w-full h-10 px-3.5 rounded-xl bg-background/80 border border-border/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={(e) =>
                    onChangeField('difficulty', e.target.value as QuestionDifficulty)
                  }
                  className="w-full h-10 px-3 rounded-xl bg-background/80 border border-border/40 text-sm text-foreground focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Company Tags</label>
                <input
                  type="text"
                  value={form.companyTags}
                  onChange={(e) => onChangeField('companyTags', e.target.value)}
                  placeholder="e.g. Google, Amazon"
                  className="w-full h-10 px-3 rounded-xl bg-background/80 border border-border/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Key Takeaway Bullets (1 per line)
              </label>
              <textarea
                rows={3}
                value={form.keyPoints}
                onChange={(e) => onChangeField('keyPoints', e.target.value)}
                placeholder="Bullet 1&#10;Bullet 2"
                className="w-full p-3 rounded-xl bg-background/80 border border-border/40 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/50 resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Model Answer (Markdown)
              </label>
              <textarea
                rows={6}
                value={form.answer}
                onChange={(e) => onChangeField('answer', e.target.value)}
                placeholder="Write clear, structured explanation with key points, trade-offs, and examples..."
                className="w-full p-3 rounded-xl bg-background/80 border border-border/40 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/50 resize-y font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Topic Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => onChangeField('tags', e.target.value)}
                placeholder="e.g. Memory, Linux, Paging, Top50"
                className="w-full h-10 px-3.5 rounded-xl bg-background/80 border border-border/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/50"
              />
            </div>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving || !form.question.trim()}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs shadow-xs"
            >
              {isSaving ? 'Saving...' : 'Save Question'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
