'use client';

import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Edit, FileText, Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { MarkdownView } from '@/components/markdown/View';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { SlideOver } from '@/components/admin/SlideOver';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';

interface SubjectGroup {
  _id: string;
  name: string;
  slug: string;
  kind: string;
  body?: string;
  description?: string;
  updatedAt?: string;
  createdAt?: string;
}

interface TopicNote {
  _id: string;
  title: string;
  body?: string;
  groupId: string;
  tags?: string[];
  updatedAt?: string;
  createdAt?: string;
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

export default function AdminTopicsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'topics' | 'subjects'>('topics');
  const [search, setSearch] = useState('');

  const [topicSlideOverOpen, setTopicSlideOverOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TopicNote | null>(null);
  const [confirmingDeleteTopic, setConfirmingDeleteTopic] = useState<TopicNote | null>(null);

  const [subjectSlideOverOpen, setSubjectSlideOverOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectGroup | null>(null);
  const [confirmingDeleteSubject, setConfirmingDeleteSubject] = useState<SubjectGroup | null>(null);

  const [editorTab, setEditorTab] = useState<'edit' | 'preview'>('edit');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [topicFormData, setTopicFormData] = useState({
    title: '',
    groupId: '',
    body: '',
  });

  const [subjectFormData, setSubjectFormData] = useState({
    name: '',
    slug: '',
    kind: 'subject',
    description: '',
  });

  const { data: subjects = [] } = useQuery(adminQueries.groups<SubjectGroup[]>());

  const {
    data: topicsResponse,
    isLoading: topicsLoading,
    error: topicsError,
  } = useQuery(adminQueries.topics<{ data: TopicNote[] }>(search));

  const topics = topicsResponse?.data || [];

  const filteredSubjects = subjects.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q);
  });

  const saveTopicMutation = useMutation({
    mutationFn: (payload: { id?: string; title: string; groupId: string; body: string }) =>
      adminApi.saveTopic(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.topics() });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      toast.add(editingTopic ? 'Topic note updated' : 'Topic note created', { type: 'success' });
      setTopicSlideOverOpen(false);
      resetTopicForm();
    },
    onError: (err: Error) => {
      toast.add('Failed to save topic note', { description: err.message, type: 'error' });
    },
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteTopic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.topics() });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      toast.add('Topic note deleted', { type: 'success' });
      setConfirmingDeleteTopic(null);
    },
    onError: (err: Error) => {
      toast.add("Couldn't delete topic note", { description: err.message, type: 'error' });
    },
  });

  const saveSubjectMutation = useMutation({
    mutationFn: (payload: {
      id?: string;
      name: string;
      slug?: string;
      kind?: string;
      description?: string;
    }) => adminApi.saveGroup(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.groups() });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.taxonomies() });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      toast.add(editingSubject ? 'Track updated' : 'Track created', {
        description: editingSubject
          ? 'Details saved.'
          : 'You can now add topic notes under this track.',
        type: 'success',
      });
      setSubjectSlideOverOpen(false);
      resetSubjectForm();
    },
    onError: (err: Error) => {
      toast.add('Failed to save track', { description: err.message, type: 'error' });
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteGroup(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.groups() });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.taxonomies() });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      toast.add('Track deleted', { type: 'success' });
      setConfirmingDeleteSubject(null);
    },
    onError: (err: Error) => {
      toast.add("Couldn't delete track", { description: err.message, type: 'error' });
    },
  });

  const resetTopicForm = () => {
    setEditingTopic(null);
    setTopicFormData({ title: '', groupId: subjects[0]?._id || '', body: '' });
    setEditorTab('edit');
  };

  const resetSubjectForm = () => {
    setEditingSubject(null);
    setSubjectFormData({ name: '', slug: '', kind: 'subject', description: '' });
  };

  const handleOpenCreateTopic = (preselectedGroupId?: string) => {
    resetTopicForm();
    setTopicFormData({ title: '', groupId: preselectedGroupId || subjects[0]?._id || '', body: '' });
    setTopicSlideOverOpen(true);
  };

  const handleOpenEditTopic = (topic: TopicNote) => {
    setEditingTopic(topic);
    setTopicFormData({
      title: topic.title,
      groupId: topic.groupId,
      body: topic.body || '',
    });
    setEditorTab('edit');
    setTopicSlideOverOpen(true);
  };

  const handleOpenCreateSubject = () => {
    resetSubjectForm();
    setSubjectSlideOverOpen(true);
  };

  const handleOpenEditSubject = (subject: SubjectGroup) => {
    setEditingSubject(subject);
    setSubjectFormData({
      name: subject.name,
      slug: subject.slug,
      kind: subject.kind || 'subject',
      description: subject.description || '',
    });
    setSubjectSlideOverOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const { url } = await adminApi.uploadFile(file);
      const imageMarkdown = `\n![${file.name.replace(/\.[^/.]+$/, '')}](${url})\n`;
      setTopicFormData((prev) => ({ ...prev, body: prev.body + imageMarkdown }));
      toast.add('Image attached', { type: 'success' });
    } catch (err: unknown) {
      toast.add('Image upload failed', {
        description: err instanceof Error ? err.message : 'Upload failed',
        type: 'error',
      });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const topicColumns: Column<TopicNote>[] = [
    {
      id: 'title',
      header: 'Topic Note',
      primary: true,
      sortValue: (row) => row.title,
      cell: (row) => {
        const parentSubject = subjects.find(
          (s) => s._id === row.groupId || s.slug === row.groupId
        );
        return (
          <div className="min-w-0">
            <span className="block truncate font-semibold text-foreground text-xs" title={row.title}>
              {row.title}
            </span>
            <span className="block truncate text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              {parentSubject ? parentSubject.name : row.groupId}
            </span>
          </div>
        );
      },
    },
    {
      id: 'contentLength',
      header: 'Size',
      sortValue: (row) => row.body?.length ?? 0,
      cell: (row) => (
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {row.body ? `${row.body.length.toLocaleString()} chars` : 'Empty'}
        </span>
      ),
    },
    {
      id: 'updatedAt',
      header: 'Updated',
      hideBelow: 'md',
      sortValue: (row) => row.updatedAt ?? null,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.updatedAt)}
        </span>
      ),
    },
  ];

  const subjectColumns: Column<SubjectGroup>[] = [
    {
      id: 'name',
      header: 'Subject / Track',
      primary: true,
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-semibold text-foreground text-xs">{row.name}</span>
            <span
              className={cn(
                'text-[10px] font-mono uppercase tracking-wider font-semibold',
                row.kind === 'advanced'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              )}
            >
              {row.kind === 'advanced' ? 'Advanced' : 'Subject'}
            </span>
          </div>
          <span className="block truncate text-[11px] font-mono text-muted-foreground mt-0.5">
            {row.kind === 'advanced' ? `/advanced/${row.slug}` : `/subjects/${row.slug}`}
          </span>
        </div>
      ),
    },
    {
      id: 'topicCount',
      header: 'Topics',
      cell: (row) => {
        const count = topics.filter((t) => t.groupId === row._id || t.groupId === row.slug).length;
        return (
          <span className="font-mono text-xs tabular-nums text-foreground">
            {count} {count === 1 ? 'note' : 'notes'}
          </span>
        );
      },
    },
    {
      id: 'updatedAt',
      header: 'Updated',
      hideBelow: 'md',
      sortValue: (row) => row.updatedAt ?? null,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.updatedAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Topics &amp; Tracks
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Create Core CS subjects, Advanced topic tracks, and Markdown concept notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenCreateSubject}
            className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>New Track</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenCreateTopic()}
            className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>New Topic Note</span>
          </button>
        </div>
      </header>

      {/* Hairline Underline Tabs */}
      <nav className="flex items-center gap-6 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('topics')}
          className={cn(
            'relative pb-3 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-2',
            activeTab === 'topics'
              ? 'text-foreground font-semibold'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <span>All Topic Notes ({topics.length})</span>
          {activeTab === 'topics' && (
            <span className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('subjects')}
          className={cn(
            'relative pb-3 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-2',
            activeTab === 'subjects'
              ? 'text-foreground font-semibold'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <span>Subjects &amp; Tracks ({subjects.length})</span>
          {activeTab === 'subjects' && (
            <span className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500" />
          )}
        </button>
      </nav>

      {activeTab === 'topics' ? (
        <DataTable
          data={topics}
          columns={topicColumns}
          getRowId={(row) => row._id}
          loading={topicsLoading}
          error={topicsError}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search topic notes…"
          exportFilename="admin-topics"
          emptyTitle="No topic notes yet"
          emptyDescription="Create a topic note under any subject or advanced track."
          emptyIcon={FileText}
          rowActions={(row) => (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                aria-label={`Edit ${row.title}`}
                onClick={() => handleOpenEditTopic(row)}
                className="size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Edit className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${row.title}`}
                onClick={() => setConfirmingDeleteTopic(row)}
                className="size-8 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          )}
          pageSize={15}
        />
      ) : (
        <DataTable
          data={filteredSubjects}
          columns={subjectColumns}
          getRowId={(row) => row._id}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search subjects or tracks…"
          exportFilename="admin-tracks"
          emptyTitle="No subjects or tracks yet"
          emptyDescription="Create your first CS subject or advanced track."
          emptyIcon={BookOpen}
          rowActions={(row) => (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleOpenCreateTopic(row._id)}
                className="h-7 px-2.5 rounded border border-border bg-card hover:border-emerald-500/50 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 cursor-pointer"
              >
                + Note
              </button>
              <button
                type="button"
                aria-label={`Edit ${row.name}`}
                onClick={() => handleOpenEditSubject(row)}
                className="size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Edit className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${row.name}`}
                onClick={() => setConfirmingDeleteSubject(row)}
                className="size-8 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          )}
          pageSize={15}
        />
      )}

      {/* Topic Note SlideOver */}
      <SlideOver
        open={topicSlideOverOpen}
        onOpenChange={setTopicSlideOverOpen}
        title={editingTopic ? `Edit: ${editingTopic.title}` : 'New Topic Note'}
        description="Write concept notes in Markdown with live preview and image uploads."
        width="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTopicSlideOverOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saveTopicMutation.isPending || !topicFormData.title || !topicFormData.groupId}
              onClick={() =>
                saveTopicMutation.mutate({
                  id: editingTopic?._id,
                  ...topicFormData,
                })
              }
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {saveTopicMutation.isPending
                ? 'Saving...'
                : editingTopic
                  ? 'Update Note'
                  : 'Create Note'}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="topic-group" className={labelClassName}>
                Target Subject / Track *
              </label>
              <button
                type="button"
                onClick={() => {
                  setTopicSlideOverOpen(false);
                  handleOpenCreateSubject();
                }}
                className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                + New track
              </button>
            </div>
            {subjects.length === 0 ? (
              <div className="p-3 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs">
                Create a subject or track before adding topic notes.
              </div>
            ) : (
              <select
                id="topic-group"
                value={topicFormData.groupId}
                onChange={(e) => setTopicFormData({ ...topicFormData, groupId: e.target.value })}
                className={`${fieldClassName} cursor-pointer`}
              >
                <option value="" disabled>
                  Select a subject...
                </option>
                {subjects.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name} ({g.kind})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="topic-title" className={labelClassName}>
              Topic Title *
            </label>
            <input
              id="topic-title"
              placeholder="e.g. Process vs Thread & Multithreading"
              value={topicFormData.title}
              onChange={(e) => setTopicFormData({ ...topicFormData, title: e.target.value })}
              className={fieldClassName}
            />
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
                  Edit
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
                  Preview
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
                rows={16}
                placeholder="Write Markdown concept note content..."
                value={topicFormData.body}
                onChange={(e) => setTopicFormData({ ...topicFormData, body: e.target.value })}
                className="w-full p-3.5 rounded-md border border-border bg-surface-sunken/40 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus:border-emerald-500/70 resize-y"
              />
            ) : (
              <div className="p-5 rounded-md border border-border bg-background min-h-[300px] max-h-[500px] overflow-y-auto">
                <MarkdownView content={topicFormData.body || 'No content written yet.'} />
              </div>
            )}
          </div>
        </div>
      </SlideOver>

      {/* Subject / Track SlideOver */}
      <SlideOver
        open={subjectSlideOverOpen}
        onOpenChange={setSubjectSlideOverOpen}
        title={editingSubject ? `Edit ${editingSubject.name}` : 'New Subject / Track'}
        description="Configure a Core Subject (/subjects) or Advanced Topic Track (/advanced)."
        width="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSubjectSlideOverOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saveSubjectMutation.isPending || !subjectFormData.name.trim()}
              onClick={() =>
                saveSubjectMutation.mutate({
                  id: editingSubject?._id,
                  ...subjectFormData,
                })
              }
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {saveSubjectMutation.isPending
                ? 'Saving...'
                : editingSubject
                  ? 'Update Track'
                  : 'Create Track'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="s-kind" className={labelClassName}>
              Category Type
            </label>
            <select
              id="s-kind"
              value={subjectFormData.kind}
              onChange={(e) => setSubjectFormData({ ...subjectFormData, kind: e.target.value })}
              className={`${fieldClassName} cursor-pointer`}
            >
              <option value="subject">Core Subject (/subjects)</option>
              <option value="advanced">Advanced Topic Track (/advanced)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="s-name" className={labelClassName}>
              Name *
            </label>
            <input
              id="s-name"
              placeholder="e.g. Operating Systems"
              value={subjectFormData.name}
              onChange={(e) => setSubjectFormData({ ...subjectFormData, name: e.target.value })}
              className={fieldClassName}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="s-slug" className={labelClassName}>
              URL Slug (Optional)
            </label>
            <input
              id="s-slug"
              placeholder="auto-generated if empty"
              value={subjectFormData.slug}
              onChange={(e) => setSubjectFormData({ ...subjectFormData, slug: e.target.value })}
              className={`${fieldClassName} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="s-desc" className={labelClassName}>
              Description (Optional)
            </label>
            <textarea
              id="s-desc"
              rows={4}
              placeholder="Brief summary shown on the syllabus page…"
              value={subjectFormData.description}
              onChange={(e) =>
                setSubjectFormData({ ...subjectFormData, description: e.target.value })
              }
              className="w-full p-3 rounded-md border border-border bg-surface-sunken/40 text-xs text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:border-emerald-500/70 resize-y"
            />
          </div>
        </div>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(confirmingDeleteTopic)}
        onOpenChange={(open) => !open && setConfirmingDeleteTopic(null)}
        itemName={confirmingDeleteTopic?.title ?? 'this topic note'}
        action="delete"
        pending={deleteTopicMutation.isPending}
        onConfirm={() =>
          confirmingDeleteTopic && deleteTopicMutation.mutate(confirmingDeleteTopic._id)
        }
      />

      <ConfirmDialog
        open={Boolean(confirmingDeleteSubject)}
        onOpenChange={(open) => !open && setConfirmingDeleteSubject(null)}
        itemName={confirmingDeleteSubject?.name ?? 'this track'}
        action="delete"
        pending={deleteSubjectMutation.isPending}
        onConfirm={() =>
          confirmingDeleteSubject && deleteSubjectMutation.mutate(confirmingDeleteSubject._id)
        }
      />
    </div>
  );
}
