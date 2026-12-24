'use client';

import { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Check,
  Edit,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { MarkdownView } from '@/components/markdown/View';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { SlideOver } from '@/components/admin/SlideOver';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { adminApi } from '@/lib/api/admin';
import { cheatsheetsApi } from '@/lib/api/cheatsheets';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';

interface Cheatsheet {
  _id: string;
  title: string;
  slug: string;
  body?: string;
  subjectId?: string;
  userId?: { name: string; email: string };
  tags: string[];
  createdAt: string;
  updatedAt?: string;
}

interface SubjectGroup {
  _id: string;
  name: string;
  slug: string;
  kind: string;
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Cheatsheet | null>(null);
  const [editorTab, setEditorTab] = useState<'edit' | 'preview'>('edit');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subjectId, setSubjectId] = useState('');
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
  const { data: subjects = [] } = useQuery(adminQueries.groups<SubjectGroup[]>());

  const cheatsheets = data?.data || [];

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setSubjectId('');
    setTagsInput('');
    setBody('');
    setEditorTab('edit');
  };

  const openCreate = () => {
    resetForm();
    setDrawerOpen(true);
  };

  const openEdit = (sheet: Cheatsheet) => {
    setEditing(sheet);
    setTitle(sheet.title || '');
    setSlug(sheet.slug || '');
    setSubjectId(sheet.subjectId || '');
    setTagsInput((sheet.tags || []).join(', '));
    setBody(sheet.body || '');
    setEditorTab('edit');
    setDrawerOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        subjectId: subjectId || undefined,
        body: body,
        tags,
      };
      return editing
        ? cheatsheetsApi.update(editing._id, payload)
        : cheatsheetsApi.create(payload);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.cheatsheets() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cheatsheets.all() });
      toast.add(editing ? 'Cheat sheet updated' : 'Cheat sheet created', {
        description: `"${saved.title}" saved successfully.`,
        type: 'success',
      });
      setDrawerOpen(false);
      resetForm();
    },
    onError: (err: unknown) => {
      toast.add(`Couldn't ${editing ? 'update' : 'create'} cheat sheet`, {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const { url } = await adminApi.uploadFile(file);
      const md = `\n![${file.name.replace(/\.[^/.]+$/, '')}](${url})\n`;
      setBody((prev) => prev + md);
      toast.add('Image uploaded & inserted', { type: 'success' });
    } catch (err: unknown) {
      toast.add('Image upload failed', {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => cheatsheetsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.cheatsheets() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cheatsheets.all() });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.cheatsheets.all() });
      toast.add(`${succeeded} deleted, ${failed} failed`, {
        type: failed > 0 ? 'error' : 'success',
      });
      bulkConfirm?.clear();
      setBulkConfirm(null);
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
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="block truncate text-xs font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left cursor-pointer"
            title={row.title}
          >
            {row.title}
          </button>
          <code className="block truncate font-mono text-[11px] text-muted-foreground">
            /{row.slug}
          </code>
        </div>
      ),
    },
    {
      id: 'size',
      header: 'Size',
      hideBelow: 'md',
      sortValue: (row) => row.body?.length ?? 0,
      cell: (row) => (
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {row.body ? `${row.body.length.toLocaleString()} chars` : 'Empty'}
        </span>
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
      id: 'createdAt',
      header: 'Updated',
      hideBelow: 'md',
      sortValue: (row) => row.updatedAt ?? row.createdAt ?? null,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.updatedAt || row.createdAt)}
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
            Create, edit with live Markdown preview, attach images, and manage reference sheets.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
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
          <div className="inline-flex items-center gap-1">
            <Link
              href={`/cheatsheets/${row.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View ${row.title}`}
              className="size-8 rounded-md text-muted-foreground hover:text-emerald-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors"
            >
              <ExternalLink className="size-3.5" />
            </Link>
            <button
              type="button"
              aria-label={`Edit ${row.title}`}
              onClick={() => openEdit(row)}
              className="size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Edit className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${row.title}`}
              onClick={() => setConfirming(row)}
              className="size-8 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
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
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) resetForm();
        }}
        title={editing ? `Edit: ${editing.title}` : 'New Cheat Sheet'}
        description="Write Markdown with live preview and attach diagrams or images."
        width="xl"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {editing && (
                <Link
                  href={`/cheatsheets/${editing.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <span>View live</span>
                  <ExternalLink className="size-3" />
                </Link>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || !title.trim()}
                className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                <span>{editing ? 'Save Changes' : 'Create Sheet'}</span>
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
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
                Slug (Optional)
              </label>
              <input
                id="sheet-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated if empty"
                className={`${fieldClassName} font-mono`}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
              <label htmlFor="sheet-subject" className={labelClassName}>
                Linked Subject (Optional)
              </label>
              <select
                id="sheet-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className={`${fieldClassName} cursor-pointer`}
              >
                <option value="">General / Unlinked</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.kind})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setEditorTab('edit')}
                  className={cn(
                    'pb-1 font-medium cursor-pointer border-b-2 transition-colors',
                    editorTab === 'edit'
                      ? 'border-emerald-500 text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  Edit Markdown
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('preview')}
                  className={cn(
                    'pb-1 font-medium cursor-pointer border-b-2 transition-colors',
                    editorTab === 'preview'
                      ? 'border-emerald-500 text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  Live Preview
                </button>
              </div>

              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 px-2.5 rounded border border-border bg-card hover:bg-surface-sunken text-[11px] font-mono text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {uploadingImage ? (
                    <Upload className="size-3 animate-spin" />
                  ) : (
                    <ImageIcon className="size-3 text-emerald-500" />
                  )}
                  <span>{uploadingImage ? 'Uploading...' : 'Attach Image'}</span>
                </button>
              </div>
            </div>

            {editorTab === 'edit' ? (
              <textarea
                id="sheet-content"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={16}
                placeholder="# Markdown Reference…"
                className="w-full p-3.5 rounded-md border border-border bg-surface-sunken/40 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:border-emerald-500/70 resize-y"
              />
            ) : (
              <div className="p-5 rounded-md border border-border bg-background min-h-[300px] max-h-[520px] overflow-y-auto">
                <MarkdownView content={body || 'No content written yet.'} />
              </div>
            )}
          </div>
        </div>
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
        pending={bulkDeleteMutation.isPending}
        onConfirm={() => bulkConfirm && bulkDeleteMutation.mutate(bulkConfirm.ids)}
      />
    </div>
  );
}
