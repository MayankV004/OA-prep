'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, FileText, Loader2, Plus, Trash2 } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { SlideOver } from '@/components/admin/SlideOver';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/toast';
import { cheatsheetsApi } from '@/lib/api/cheatsheets';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';

interface Cheatsheet {
  _id: string;
  title: string;
  slug: string;
  userId?: { name: string; email: string };
  tags: string[];
  createdAt: string;
}

function relative(value?: string) {
  if (!value) return '—';
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return '—';
  }
}

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

export default function AdminCheatsheetsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [body, setBody] = useState('');

  const [confirming, setConfirming] = useState<Cheatsheet | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState<{
    ids: string[];
    clear: () => void;
  } | null>(null);

  const { data, isLoading, error } = useQuery(
    adminQueries.cheatsheets<{ data: Cheatsheet[] }>(search)
  );

  const cheatsheets = data?.data || [];

  const createMutation = useMutation({
    mutationFn: (payload: { title: string; slug?: string; body?: string; tags?: string[] }) =>
      cheatsheetsApi.create(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.cheatsheets() });
      toast.add('Cheat sheet created', {
        description: `"${created.title}" saved successfully.`,
        type: 'success',
      });
      setCreateOpen(false);
      setTitle('');
      setSlug('');
      setTagsInput('');
      setBody('');
    },
    onError: (err: unknown) => {
      toast.add("Couldn't create cheat sheet", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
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

  const deleteMutation = useMutation({
    mutationFn: (id: string) => cheatsheetsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.cheatsheets() });
      toast.add('Cheat sheet deleted', { type: 'success' });
      setConfirming(null);
    },
    onError: (err: unknown) => {
      toast.add("Couldn't delete cheat sheet", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(ids.map((id) => cheatsheetsApi.delete(id)));
      return {
        succeeded: results.filter((r) => r.status === 'fulfilled').length,
        failed: results.filter((r) => r.status === 'rejected').length,
      };
    },
    onSuccess: ({ succeeded, failed }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.cheatsheets() });
      toast.add(`${succeeded} deleted, ${failed} failed`, {
        type: failed > 0 ? 'error' : 'success',
      });
      bulkConfirm?.clear();
      setBulkConfirm(null);
    },
    onError: () => {
      toast.add("Couldn't delete the selected cheat sheets", { type: 'error' });
    },
  });

  const columns: Column<Cheatsheet>[] = [
    {
      id: 'title',
      header: 'Sheet',
      primary: true,
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="min-w-0">
          <span className="block truncate text-xs font-semibold text-foreground" title={row.title}>
            {row.title}
          </span>
          <code className="block truncate font-mono text-[11px] text-muted-foreground">
            /{row.slug}
          </code>
        </div>
      ),
    },
    {
      id: 'tags',
      header: 'Tags',
      hideBelow: 'sm',
      sortValue: (row) => row.tags?.length ?? 0,
      cell: (row) =>
        row.tags?.length ? (
          <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
            {row.tags.slice(0, 3).join(' · ')}
            {row.tags.length > 3 ? ` +${row.tags.length - 3}` : ''}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: 'author',
      header: 'Author',
      hideBelow: 'lg',
      sortValue: (row) => row.userId?.name ?? null,
      cell: (row) =>
        row.userId ? (
          <div className="min-w-0">
            <span className="block truncate text-xs font-medium text-foreground">
              {row.userId.name}
            </span>
            <span className="block truncate text-[11px] font-mono text-muted-foreground">
              {row.userId.email}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Unknown</span>
        ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      hideBelow: 'md',
      sortValue: (row) => row.createdAt ?? null,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Cheat Sheets
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage published Markdown reference sheets across the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="size-3.5" />
          <span>New Cheat Sheet</span>
        </button>
      </header>

      <DataTable
        data={cheatsheets}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search cheat sheets…"
        exportFilename="admin-cheatsheets"
        emptyTitle="No cheat sheets yet"
        emptyDescription="Create a Markdown quick-reference sheet to publish it here."
        emptyIcon={FileText}
        rowActions={(row) => (
          <button
            type="button"
            aria-label={`Delete ${row.title}`}
            onClick={() => setConfirming(row)}
            className="size-8 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
        bulkActions={(ids, clear) => (
          <button
            type="button"
            onClick={() => setBulkConfirm({ ids, clear })}
            className="h-7 px-3 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
          >
            Delete
          </button>
        )}
        pageSize={15}
      />

      <SlideOver
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New Cheat Sheet"
        description="Add a Markdown quick-reference sheet."
        width="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={createMutation.isPending || !title.trim()}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {createMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              <span>Create Sheet</span>
            </button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleCreate}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="sheet-title" className={labelClassName}>
                Title *
              </label>
              <input
                id="sheet-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Big-O Reference"
                required
                className={fieldClassName}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sheet-slug" className={labelClassName}>
                Custom Slug (Optional)
              </label>
              <input
                id="sheet-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. big-o-reference"
                className={`${fieldClassName} font-mono`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sheet-tags" className={labelClassName}>
              Tags (Comma-separated)
            </label>
            <input
              id="sheet-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="complexity, dsa, interview"
              className={fieldClassName}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sheet-content" className={labelClassName}>
              Initial Content (Markdown)
            </label>
            <textarea
              id="sheet-content"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              placeholder="# Markdown Reference…"
              className="w-full p-3.5 rounded-md border border-border bg-surface-sunken/40 font-mono text-xs text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:border-emerald-500/70 resize-y"
            />
          </div>
        </form>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(confirming)}
        onOpenChange={(open) => !open && setConfirming(null)}
        itemName={confirming?.title ?? 'this cheat sheet'}
        action="delete"
        pending={deleteMutation.isPending}
        onConfirm={() => confirming && deleteMutation.mutate(confirming._id)}
      />

      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        onOpenChange={(open) => !open && setBulkConfirm(null)}
        itemName={`${bulkConfirm?.ids.length ?? 0} cheat sheets`}
        action="delete"
        confirmLabel="Yes, delete all"
        description={`This will permanently delete ${bulkConfirm?.ids.length ?? 0} cheat sheets. This action cannot be undone.`}
        pending={bulkDeleteMutation.isPending}
        onConfirm={() => bulkConfirm && bulkDeleteMutation.mutate(bulkConfirm.ids)}
      />
    </div>
  );
}
