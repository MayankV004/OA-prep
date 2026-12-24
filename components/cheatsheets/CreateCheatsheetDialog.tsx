'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { Check, Loader2 } from 'lucide-react';
import { cheatsheetsApi } from '@/lib/api/cheatsheets';
import { queryKeys } from '@/lib/query-keys';

interface CreateCheatsheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

export function CreateCheatsheetDialog({ open, onOpenChange }: CreateCheatsheetDialogProps) {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [body, setBody] = useState('');

  const createMutation = useMutation({
    mutationFn: cheatsheetsApi.create,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cheatsheets.all() });
      toast.add('Cheat Sheet Created!', {
        description: `"${created.title}" saved successfully.`,
        type: 'success',
      });
      onOpenChange(false);
      setTitle('');
      setSlug('');
      setTagsInput('');
      setBody('');
      router.push(`/cheatsheets/${created.slug}`);
    },
    onError: (err: Error) => {
      toast.add('Failed to Create Sheet', {
        description: err.message,
        type: 'error',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    createMutation.mutate({
      title: title.trim(),
      slug: slug.trim() || undefined,
      body: body.trim() || undefined,
      tags,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-border space-y-1">
          <DialogTitle className="text-base font-display font-bold tracking-tight">
            Create Cheat Sheet
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Add a new Markdown reference guide to the platform.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className={labelClassName}>Title *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Big-O Complexity & Data Structures"
              required
              className={fieldClassName}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className={labelClassName}>Custom Slug (Optional)</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. big-o-reference"
                className={`${fieldClassName} font-mono`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelClassName}>Tags (Comma-separated)</label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="e.g. DSA, Algorithms"
                className={fieldClassName}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>Initial Content (Markdown)</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={'# Big-O Reference\n\n## Time Complexities\n- Array Lookup: O(1)'}
              rows={5}
              className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs font-mono text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || !title.trim()}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {createMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              <span>Create Sheet</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
