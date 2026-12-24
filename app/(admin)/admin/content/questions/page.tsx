'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FolderPlus, MessageSquareText, Plus, Trash2, X } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';

import { DataTable, type Column } from '@/components/admin/DataTable';
import { SlideOver } from '@/components/admin/SlideOver';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { PageHeading, Text } from '@/components/ui/typography';
import { cn } from '@/lib/utils';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { groupQueries } from '@/lib/queries/content';
import { queryKeys } from '@/lib/query-keys';

interface Question {
  _id: string;
  question: string;
  subjectId: string;
  difficulty?: string;
  companyTags?: string[];
  tags?: string[];
  createdAt?: string;
}

interface Group {
  _id: string;
  name: string;
  slug: string;
}

function relative(value?: string) {
  if (!value) return '—';
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return '—';
  }
}

/** Difficulty is never colour-only — the label always rides along in the badge. */
function DifficultyBadge({ value }: { value?: string }) {
  const key = (value ?? '').toLowerCase();
  const tone =
    key === 'easy'
      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
      : key === 'medium'
        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
        : key === 'hard'
          ? 'bg-red-500/15 text-red-400 border border-red-500/30'
          : 'bg-muted text-muted-foreground';

  return (
    <span className={cn('px-2 py-0.5 rounded-md text-2xs font-semibold uppercase tracking-wider', tone)}>
      {value || 'Medium'}
    </span>
  );
}

export default function AdminQuestionsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [topicCreateOpen, setTopicCreateOpen] = useState(false);
  const [topicConfirmDelete, setTopicConfirmDelete] = useState<Group | null>(null);
  const [confirming, setConfirming] = useState<Question | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState<{
    ids: string[];
    clear: () => void;
  } | null>(null);

  // Flashcard Topic Form State
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicDescription, setNewTopicDescription] = useState('');

  // Form State
  const [formQuestion, setFormQuestion] = useState('');
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [formCompanyTags, setFormCompanyTags] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formKeyPoints, setFormKeyPoints] = useState('');
  const [formAnswer, setFormAnswer] = useState('');

  // Fetch dedicated Interview Flashcard Topics (separate from /subjects)
  const { data: groups = [] } = useQuery(
    groupQueries.byKind<Group[]>('interview')
  );

  const createTopicMutation = useMutation({
    mutationFn: (payload: { name: string; description?: string }) =>
      adminApi.saveGroup({
        kind: 'interview',
        name: payload.name,
        description: payload.description,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.byKind('interview') });
      queryClient.invalidateQueries({ queryKey: ['questions', 'stats'] });
      toast.add('Flashcard topic created', { type: 'success' });
      setTopicCreateOpen(false);
      setNewTopicName('');
      setNewTopicDescription('');
    },
    onError: (err: unknown) => {
      toast.add("Couldn't create flashcard topic", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteGroup(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.byKind('interview') });
      queryClient.invalidateQueries({ queryKey: ['questions', 'stats'] });
      toast.add('Flashcard topic deleted', { type: 'success' });
      setTopicConfirmDelete(null);
    },
    onError: (err: unknown) => {
      toast.add("Couldn't delete flashcard topic", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const handleCreateTopicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) {
      toast.add('Please enter a topic name', { type: 'error' });
      return;
    }
    createTopicMutation.mutate({
      name: newTopicName.trim(),
      description: newTopicDescription.trim() || undefined,
    });
  };

  const subjectMap = new Map(groups.map((g) => [g._id, g.name]));

  // Fetch Questions
  const { data, isLoading, error } = useQuery(
    adminQueries.questions<{ data: Question[] }>(search)
  );

  const questions = data?.data || [];

  // Create Question Mutation
  const createMutation = useMutation({
    mutationFn: (payload: {
      question: string;
      subjectId: string;
      difficulty: 'Easy' | 'Medium' | 'Hard';
      companyTags: string[];
      tags: string[];
      keyPoints: string[];
      answer: string;
      isSystem: boolean;
    }) => adminApi.createQuestion(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.questions() });
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast.add('Question created successfully', { type: 'success' });
      setCreateOpen(false);
      // Reset form
      setFormQuestion('');
      setFormSubjectId('');
      setFormDifficulty('Medium');
      setFormCompanyTags('');
      setFormTags('');
      setFormKeyPoints('');
      setFormAnswer('');
    },
    onError: (err: unknown) => {
      toast.add("Couldn't create question", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestion.trim() || !formSubjectId) {
      toast.add('Please enter a question and select a subject', { type: 'error' });
      return;
    }

    const companyTags = formCompanyTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const tags = formTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const keyPoints = formKeyPoints
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    createMutation.mutate({
      question: formQuestion.trim(),
      subjectId: formSubjectId,
      difficulty: formDifficulty,
      companyTags,
      tags,
      keyPoints,
      answer: formAnswer.trim(),
      isSystem: true,
    });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteQuestion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.questions() });
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast.add('Question deleted', { type: 'success' });
      setConfirming(null);
    },
    onError: (err: unknown) => {
      toast.add("Couldn't delete question", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(
        ids.map((id) => adminApi.deleteQuestion(id))
      );
      return {
        succeeded: results.filter((r) => r.status === 'fulfilled').length,
        failed: results.filter((r) => r.status === 'rejected').length,
      };
    },
    onSuccess: ({ succeeded, failed }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.questions() });
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      toast.add(`${succeeded} deleted, ${failed} failed`, {
        type: failed > 0 ? 'error' : 'success',
      });
      bulkConfirm?.clear();
      setBulkConfirm(null);
    },
    onError: () => {
      toast.add("Couldn't delete the selected questions", { type: 'error' });
    },
  });

  const columns: Column<Question>[] = [
    {
      id: 'question',
      header: 'Question',
      primary: true,
      className: 'max-w-md',
      sortValue: (row) => row.question,
      cell: (row) => (
        <div className="space-y-1 py-1">
          <span
            title={row.question}
            className="line-clamp-2 font-medium text-foreground [overflow-wrap:anywhere]"
          >
            {row.question}
          </span>
          {row.companyTags && row.companyTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {row.companyTags.slice(0, 3).map((comp) => (
                <span
                  key={comp}
                  className="text-3xs font-mono px-1.5 py-0.5 rounded bg-surface-sunken text-muted-foreground border border-border/40"
                >
                  {comp}
                </span>
              ))}
              {row.companyTags.length > 3 && (
                <span className="text-3xs text-muted-foreground">+{row.companyTags.length - 3}</span>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'difficulty',
      header: 'Difficulty',
      sortValue: (row) => row.difficulty ?? 'Medium',
      cell: (row) => <DifficultyBadge value={row.difficulty} />,
    },
    {
      id: 'subjectId',
      header: 'Flashcard Topic',
      hideBelow: 'lg',
      sortValue: (row) => subjectMap.get(row.subjectId) || row.subjectId,
      cell: (row) => (
        <span className="rounded bg-muted/70 px-2 py-1 font-mono text-xs text-foreground font-medium">
          {subjectMap.get(row.subjectId) || 'Unassigned'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      hideBelow: 'md',
      sortValue: (row) => row.createdAt ?? null,
      cell: (row) => (
        <Text as="span" size="caption" tone="muted" numeric>
          {relative(row.createdAt)}
        </Text>
      ),
    },
  ];

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" onClick={() => setTopicCreateOpen(true)}>
        <FolderPlus className="size-4" aria-hidden />
        New topic
      </Button>
      <Button onClick={() => setCreateOpen(true)}>
        <Plus className="size-4" aria-hidden />
        Add question
      </Button>
    </div>
  );

  const addQuestionButton = (
    <Button onClick={() => setCreateOpen(true)}>
      <Plus className="size-4" aria-hidden />
      Add question
    </Button>
  );

  return (
    <div className="space-y-6">
      <PageHeading
        overline="Content"
        title="Interview flashcards"
        description="Dedicated flashcard topics and Q&A cards shown on /interview (separate from /subjects)."
        actions={headerActions}
      />

      {/* Dedicated Flashcard Topics strip */}
      <div className="space-y-2.5 border-y border-border py-4">
        <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
          <span>Flashcard topics ({groups.length})</span>
          <button
            type="button"
            onClick={() => setTopicCreateOpen(true)}
            className="text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            + Create topic
          </button>
        </div>

        {groups.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No flashcard topics created yet. Create a topic first — only these topics appear on <code className="font-mono">/interview</code>.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {groups.map((g) => (
              <span
                key={g._id}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card pl-3 pr-1.5 py-1 text-xs font-mono text-foreground"
              >
                <span>{g.name}</span>
                <button
                  type="button"
                  onClick={() => setTopicConfirmDelete(g)}
                  aria-label={`Delete ${g.name} topic`}
                  className="p-0.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <DataTable
        data={questions}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search questions by text…"
        emptyTitle="No questions yet"
        emptyDescription="Interview questions will appear here once seeded or created."
        emptyIcon={MessageSquareText}
        emptyAction={addQuestionButton}
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete question"
            className="size-11 text-text-muted hover:text-destructive md:size-8"
            onClick={() => setConfirming(row)}
          >
            <Trash2 className="size-4" aria-hidden />
          </Button>
        )}
        bulkActions={(ids, clear) => (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setBulkConfirm({ ids, clear })}
          >
            <Trash2 className="size-3.5" aria-hidden />
            Delete
          </Button>
        )}
        pageSize={15}
      />

      {/* Add Question SlideOver */}
      <SlideOver
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add Curated Question"
        description="Add a placement interview question to the platform bank. Markdown formatting is supported."
        width="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateSubmit}
              disabled={createMutation.isPending || !formQuestion.trim() || !formSubjectId}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold"
            >
              {createMutation.isPending ? 'Saving...' : 'Save Question'}
            </Button>
          </>
        }
      >
        <form className="space-y-5" onSubmit={handleCreateSubmit}>
          <div className="space-y-2">
            <Label htmlFor="question-body">Question Title *</Label>
            <Textarea
              id="question-body"
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              rows={3}
              required
              placeholder="e.g. Explain how Virtual Memory and Paging work, and what causes Thrashing."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="question-subject">Flashcard Topic *</Label>
              <select
                id="question-subject"
                value={formSubjectId}
                onChange={(e) => setFormSubjectId(e.target.value)}
                required
                className="h-10 w-full rounded-lg border border-border/50 bg-surface-sunken px-3 text-sm text-foreground outline-none focus:border-emerald-500/50"
              >
                <option value="">
                  {groups.length === 0 ? 'Create a topic first...' : 'Select a flashcard topic...'}
                </option>
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="question-difficulty">Difficulty</Label>
              <select
                id="question-difficulty"
                value={formDifficulty}
                onChange={(e) => setFormDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                className="h-10 w-full rounded-lg border border-border/50 bg-surface-sunken px-3 text-sm text-foreground outline-none focus:border-emerald-500/50"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company-tags">Company Tags</Label>
              <Input
                id="company-tags"
                value={formCompanyTags}
                onChange={(e) => setFormCompanyTags(e.target.value)}
                placeholder="e.g. Google, Amazon, Uber"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="topic-tags">Topic Tags</Label>
              <Input
                id="topic-tags"
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="e.g. Memory, Linux, Paging"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="key-points">Key Bullets (1 per line for quick flashcard recall)</Label>
            <Textarea
              id="key-points"
              value={formKeyPoints}
              onChange={(e) => setFormKeyPoints(e.target.value)}
              rows={3}
              placeholder="Process has isolated virtual memory space&#10;MMU translates virtual to physical address&#10;Thrashing happens when page fault rate surges"
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="question-answer">Model Answer (Markdown)</Label>
            <Textarea
              id="question-answer"
              value={formAnswer}
              onChange={(e) => setFormAnswer(e.target.value)}
              rows={8}
              placeholder="Structured explanation with architecture trade-offs, diagrams, and examples..."
              className="font-mono text-xs leading-relaxed"
            />
          </div>
        </form>
      </SlideOver>

      {/* Create Flashcard Topic SlideOver */}
      <SlideOver
        open={topicCreateOpen}
        onOpenChange={setTopicCreateOpen}
        title="New Flashcard Topic"
        description="Topics created here appear exclusively on /interview, separate from Core Subjects."
        width="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setTopicCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateTopicSubmit}
              disabled={createTopicMutation.isPending || !newTopicName.trim()}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold"
            >
              {createTopicMutation.isPending ? 'Creating...' : 'Create Topic'}
            </Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleCreateTopicSubmit}>
          <div className="space-y-2">
            <Label htmlFor="flashcard-topic-name">Topic Name *</Label>
            <Input
              id="flashcard-topic-name"
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              required
              placeholder="e.g. Operating Systems Flashcards"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="flashcard-topic-desc">Description</Label>
            <Textarea
              id="flashcard-topic-desc"
              value={newTopicDescription}
              onChange={(e) => setNewTopicDescription(e.target.value)}
              rows={3}
              placeholder="Short summary shown on the /interview topic card."
            />
          </div>
        </form>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(topicConfirmDelete)}
        onOpenChange={(open) => !open && setTopicConfirmDelete(null)}
        itemName={topicConfirmDelete?.name || 'this topic'}
        action="delete"
        description="Removes this topic from /interview. Existing questions referencing it will remain in the admin list until reassigned or deleted."
        pending={deleteTopicMutation.isPending}
        onConfirm={() => topicConfirmDelete && deleteTopicMutation.mutate(topicConfirmDelete._id)}
      />

      <ConfirmDialog
        open={Boolean(confirming)}
        onOpenChange={(open) => !open && setConfirming(null)}
        itemName={
          confirming
            ? confirming.question.length > 60
              ? `${confirming.question.slice(0, 60)}…`
              : confirming.question
            : 'this question'
        }
        action="delete"
        pending={deleteMutation.isPending}
        onConfirm={() => confirming && deleteMutation.mutate(confirming._id)}
      />

      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        onOpenChange={(open) => !open && setBulkConfirm(null)}
        itemName={`${bulkConfirm?.ids.length ?? 0} questions`}
        action="delete"
        confirmLabel="Yes, delete all"
        description={`This will permanently delete ${bulkConfirm?.ids.length ?? 0} questions. This action cannot be undone.`}
        pending={bulkDeleteMutation.isPending}
        onConfirm={() => bulkConfirm && bulkDeleteMutation.mutate(bulkConfirm.ids)}
      />
    </div>
  );
}
