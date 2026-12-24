'use client';

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Copy,
  Edit,
  FolderPlus,
  Loader2,
  MessageSquareText,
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
import { adminQueries } from '@/lib/queries/admin';
import { groupQueries } from '@/lib/queries/content';
import { queryKeys } from '@/lib/query-keys';

interface Question {
  _id: string;
  question: string;
  answer?: string;
  keyPoints?: string[];
  subjectId?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  companyTags?: string[];
  tags?: string[];
  createdAt?: string;
}

interface Group {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

interface ImportItem {
  question: string;
  answer?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  keyPoints?: string[];
  companyTags?: string[];
  tags?: string[];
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

function parseBulkInput(raw: string): { items: ImportItem[]; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { items: [] };

  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) return { items: [], error: 'JSON must be an array of flashcard objects.' };
      const items: ImportItem[] = parsed
        .filter((x) => x && typeof x.question === 'string' && x.question.trim())
        .map((x) => ({
          question: String(x.question).trim(),
          answer: typeof x.answer === 'string' ? x.answer : '',
          difficulty:
            x.difficulty === 'Easy' || x.difficulty === 'Hard' || x.difficulty === 'Medium'
              ? x.difficulty
              : 'Medium',
          keyPoints: Array.isArray(x.keyPoints)
            ? x.keyPoints.map(String).filter(Boolean)
            : typeof x.keyPoints === 'string'
              ? x.keyPoints.split('|').map((s: string) => s.trim()).filter(Boolean)
              : [],
          companyTags: Array.isArray(x.companyTags)
            ? x.companyTags.map(String).filter(Boolean)
            : typeof x.companyTags === 'string'
              ? x.companyTags.split('|').map((s: string) => s.trim()).filter(Boolean)
              : [],
          tags: Array.isArray(x.tags)
            ? x.tags.map(String).filter(Boolean)
            : typeof x.tags === 'string'
              ? x.tags.split('|').map((s: string) => s.trim()).filter(Boolean)
              : [],
        }));
      return items.length > 0
        ? { items }
        : { items: [], error: 'No valid cards with a "question" field found.' };
    } catch (e) {
      return { items: [], error: e instanceof Error ? e.message : 'Invalid JSON syntax.' };
    }
  }

  // CSV parser: question,difficulty,answer,keyPoints(pipe),companyTags(pipe),tags(pipe)
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
  const startIdx = lines[0]?.toLowerCase().startsWith('question,') ? 1 : 0;
  const items: ImportItem[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const parts = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) ?? lines[i].split(',');
    const clean = (val?: string) => (val ?? '').trim().replace(/^"|"$/g, '').replace(/""/g, '"');
    const q = clean(parts[0]);
    if (!q) continue;
    const diffRaw = clean(parts[1]);
    const difficulty =
      diffRaw === 'Easy' || diffRaw === 'Hard' || diffRaw === 'Medium' ? diffRaw : 'Medium';
    items.push({
      question: q,
      difficulty,
      answer: clean(parts[2]),
      keyPoints: clean(parts[3]).split('|').map((s) => s.trim()).filter(Boolean),
      companyTags: clean(parts[4]).split('|').map((s) => s.trim()).filter(Boolean),
      tags: clean(parts[5]).split('|').map((s) => s.trim()).filter(Boolean),
    });
  }

  return items.length > 0
    ? { items }
    : { items: [], error: 'Could not parse any rows. Provide JSON array or CSV lines.' };
}

export default function AdminQuestionsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');

  // Card drawer state
  const [cardDrawerOpen, setCardDrawerOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Question | null>(null);
  const [answerTab, setAnswerTab] = useState<'edit' | 'preview'>('edit');
  const [formQuestion, setFormQuestion] = useState('');
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [formCompanyTags, setFormCompanyTags] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formKeyPoints, setFormKeyPoints] = useState('');
  const [formAnswer, setFormAnswer] = useState('');

  // Topic drawer state
  const [topicDrawerOpen, setTopicDrawerOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Group | null>(null);
  const [topicName, setTopicName] = useState('');
  const [topicDescription, setTopicDescription] = useState('');

  // Import drawer state
  const [importOpen, setImportOpen] = useState(false);
  const [importTopicId, setImportTopicId] = useState('');
  const [importRaw, setImportRaw] = useState('');

  // Confirmations
  const [topicConfirmDelete, setTopicConfirmDelete] = useState<Group | null>(null);
  const [confirmingCard, setConfirmingCard] = useState<Question | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState<{ ids: string[]; clear: () => void } | null>(null);
  const [bulkMoveTopicId, setBulkMoveTopicId] = useState('');

  const { data: groups = [] } = useQuery(groupQueries.byKind<Group[]>('interview'));
  const { data, isLoading, error } = useQuery(adminQueries.questions<{ data: Question[] }>(search));

  const allQuestions = useMemo(() => data?.data || [], [data]);
  const subjectMap = useMemo(() => new Map(groups.map((g) => [g._id, g.name])), [groups]);

  const countsByTopic = useMemo(() => {
    const counts = new Map<string, number>();
    let ungrouped = 0;
    for (const q of allQuestions) {
      if (!q.subjectId || !subjectMap.has(q.subjectId)) {
        ungrouped += 1;
      } else {
        counts.set(q.subjectId, (counts.get(q.subjectId) ?? 0) + 1);
      }
    }
    return { counts, ungrouped };
  }, [allQuestions, subjectMap]);

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (selectedTopicId === 'ungrouped') {
        if (q.subjectId && subjectMap.has(q.subjectId)) return false;
      } else if (selectedTopicId !== 'all' && q.subjectId !== selectedTopicId) {
        return false;
      }
      if (difficultyFilter !== 'all' && (q.difficulty || 'Medium') !== difficultyFilter) {
        return false;
      }
      return true;
    });
  }, [allQuestions, selectedTopicId, difficultyFilter, subjectMap]);

  const parsedImport = useMemo(() => parseBulkInput(importRaw), [importRaw]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.questions() });
    queryClient.invalidateQueries({ queryKey: queryKeys.groups.byKind('interview') });
    queryClient.invalidateQueries({ queryKey: ['questions'] });
  };

  // Topic CRUD
  const saveTopicMutation = useMutation({
    mutationFn: () =>
      adminApi.saveGroup({
        id: editingTopic?._id,
        kind: 'interview',
        name: topicName.trim(),
        description: topicDescription.trim() || undefined,
      }),
    onSuccess: () => {
      invalidateAll();
      toast.add(editingTopic ? 'Topic updated' : 'Flashcard topic created', { type: 'success' });
      setTopicDrawerOpen(false);
      setEditingTopic(null);
      setTopicName('');
      setTopicDescription('');
    },
    onError: (err: unknown) => {
      toast.add("Couldn't save topic", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteGroup(id),
    onSuccess: (_, id) => {
      invalidateAll();
      if (selectedTopicId === id) setSelectedTopicId('all');
      toast.add('Topic deleted', { type: 'success' });
      setTopicConfirmDelete(null);
    },
    onError: (err: unknown) => {
      toast.add("Couldn't delete topic", {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  // Card CRUD
  const resetCardForm = () => {
    setEditingCard(null);
    setFormQuestion('');
    setFormSubjectId(
      selectedTopicId !== 'all' && selectedTopicId !== 'ungrouped'
        ? selectedTopicId
        : groups[0]?._id || ''
    );
    setFormDifficulty('Medium');
    setFormCompanyTags('');
    setFormTags('');
    setFormKeyPoints('');
    setFormAnswer('');
    setAnswerTab('edit');
  };

  const openCreateCard = (presetTopicId?: string) => {
    resetCardForm();
    if (presetTopicId) setFormSubjectId(presetTopicId);
    setCardDrawerOpen(true);
  };

  const openEditCard = (card: Question) => {
    setEditingCard(card);
    setFormQuestion(card.question || '');
    setFormSubjectId(card.subjectId || groups[0]?._id || '');
    setFormDifficulty(card.difficulty || 'Medium');
    setFormCompanyTags((card.companyTags || []).join(', '));
    setFormTags((card.tags || []).join(', '));
    setFormKeyPoints((card.keyPoints || []).join('\n'));
    setFormAnswer(card.answer || '');
    setAnswerTab('edit');
    setCardDrawerOpen(true);
  };

  const saveCardMutation = useMutation({
    mutationFn: () => {
      const payload = {
        question: formQuestion.trim(),
        subjectId: formSubjectId,
        difficulty: formDifficulty,
        companyTags: formCompanyTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        tags: formTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        keyPoints: formKeyPoints
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        answer: formAnswer,
      };
      return editingCard
        ? adminApi.updateQuestion(editingCard._id, payload)
        : adminApi.createQuestion(payload);
    },
    onSuccess: () => {
      invalidateAll();
      toast.add(editingCard ? 'Flashcard updated' : 'Flashcard created', { type: 'success' });
      setCardDrawerOpen(false);
      resetCardForm();
    },
    onError: (err: unknown) => {
      toast.add(`Couldn't ${editingCard ? 'update' : 'create'} flashcard`, {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const duplicateCardMutation = useMutation({
    mutationFn: (card: Question) =>
      adminApi.createQuestion({
        question: `${card.question} (Copy)`,
        subjectId: card.subjectId || groups[0]?._id || '',
        difficulty: card.difficulty || 'Medium',
        companyTags: card.companyTags || [],
        tags: card.tags || [],
        keyPoints: card.keyPoints || [],
        answer: card.answer || '',
      }),
    onSuccess: () => {
      invalidateAll();
      toast.add('Flashcard duplicated', { type: 'success' });
    },
  });

  const deleteCardMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteQuestion(id),
    onSuccess: () => {
      invalidateAll();
      toast.add('Flashcard deleted', { type: 'success' });
      setConfirmingCard(null);
    },
  });

  const bulkImportMutation = useMutation({
    mutationFn: () =>
      adminApi.bulkImportQuestions<{ count: number }>({
        subjectId: importTopicId,
        items: parsedImport.items,
      }),
    onSuccess: (res) => {
      invalidateAll();
      toast.add(`Imported ${res.count} flashcards`, { type: 'success' });
      setImportOpen(false);
      setImportRaw('');
    },
    onError: (err: unknown) => {
      toast.add('Bulk import failed', {
        description: err instanceof Error ? err.message : undefined,
        type: 'error',
      });
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: (payload: { ids: string[]; subjectId?: string; difficulty?: string }) =>
      adminApi.bulkUpdateQuestions<{ modifiedCount: number }>(payload),
    onSuccess: (res) => {
      invalidateAll();
      toast.add(`Updated ${res.modifiedCount} flashcards`, { type: 'success' });
      setBulkMoveTopicId('');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => adminApi.bulkDeleteQuestions<{ deletedCount: number }>(ids),
    onSuccess: (res) => {
      invalidateAll();
      toast.add(`Deleted ${res.deletedCount} flashcards`, { type: 'success' });
      bulkConfirm?.clear();
      setBulkConfirm(null);
    },
  });

  const columns: Column<Question>[] = [
    {
      id: 'question',
      header: 'Question',
      primary: true,
      sortValue: (row) => row.question,
      cell: (row) => (
        <button
          type="button"
          onClick={() => openEditCard(row)}
          className="text-left min-w-0 block max-w-lg group cursor-pointer"
        >
          <span className="text-xs font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors block line-clamp-2">
            {row.question}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground block mt-0.5">
            {row.subjectId && subjectMap.has(row.subjectId)
              ? subjectMap.get(row.subjectId)
              : 'Ungrouped'}
            {row.companyTags?.length ? ` · ${row.companyTags.slice(0, 3).join(', ')}` : ''}
          </span>
        </button>
      ),
    },
    {
      id: 'difficulty',
      header: 'Difficulty',
      sortValue: (row) => row.difficulty ?? 'Medium',
      cell: (row) => (
        <span
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider font-semibold',
            row.difficulty === 'Easy'
              ? 'text-emerald-600 dark:text-emerald-400'
              : row.difficulty === 'Hard'
                ? 'text-rose-500'
                : 'text-amber-600 dark:text-amber-400'
          )}
        >
          {row.difficulty || 'Medium'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Added',
      hideBelow: 'md',
      sortValue: (row) => row.createdAt ?? '',
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {relative(row.createdAt)}
        </span>
      ),
    },
  ];

  const activeTopicName =
    selectedTopicId === 'all'
      ? 'All Topics'
      : selectedTopicId === 'ungrouped'
        ? 'Ungrouped'
        : subjectMap.get(selectedTopicId) || 'Deck';

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Interview Flashcards Studio
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Organize dedicated interview decks by topic, edit cards with Markdown preview, move or update in bulk, and import JSON/CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditingTopic(null);
              setTopicName('');
              setTopicDescription('');
              setTopicDrawerOpen(true);
            }}
            className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="size-3.5" />
            <span>New Topic</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImportTopicId(
                selectedTopicId !== 'all' && selectedTopicId !== 'ungrouped'
                  ? selectedTopicId
                  : groups[0]?._id || ''
              );
              setImportOpen(true);
            }}
            disabled={groups.length === 0}
            className="h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/50 disabled:opacity-45 text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="size-3.5" />
            <span>Bulk Import</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateCard()}
            disabled={groups.length === 0}
            className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>New Flashcard</span>
          </button>
        </div>
      </header>

      {/* Split Workspace: Topic Rail + Deck Table */}
      <div className="grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)] gap-6 items-start">
        {/* Left Topic Rail */}
        <aside className="border border-border rounded-lg bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground font-semibold">
              Flashcard Topics
            </span>
            <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
              {groups.length}
            </span>
          </div>

          <ul className="divide-y divide-border/70">
            <li>
              <button
                type="button"
                onClick={() => setSelectedTopicId('all')}
                className={cn(
                  'w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer',
                  selectedTopicId === 'all'
                    ? 'bg-emerald-500/[0.09] text-emerald-600 dark:text-emerald-400 font-semibold border-l-2 border-emerald-500'
                    : 'text-foreground hover:bg-surface-sunken/35'
                )}
              >
                <span>All Topics</span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {allQuestions.length}
                </span>
              </button>
            </li>

            {groups.map((g) => {
              const count = countsByTopic.counts.get(g._id) ?? 0;
              const isActive = selectedTopicId === g._id;
              return (
                <li
                  key={g._id}
                  className={cn(
                    'group flex items-center justify-between gap-1 transition-colors',
                    isActive
                      ? 'bg-emerald-500/[0.09] border-l-2 border-emerald-500'
                      : 'hover:bg-surface-sunken/35'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedTopicId(g._id)}
                    className={cn(
                      'flex-1 min-w-0 px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs cursor-pointer',
                      isActive
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-foreground'
                    )}
                  >
                    <span className="truncate">{g.name}</span>
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
                      {count}
                    </span>
                  </button>
                  <div className="pr-2 flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      title={`Edit ${g.name}`}
                      onClick={() => {
                        setEditingTopic(g);
                        setTopicName(g.name);
                        setTopicDescription(g.description || '');
                        setTopicDrawerOpen(true);
                      }}
                      className="size-6 rounded text-muted-foreground hover:text-foreground inline-flex items-center justify-center cursor-pointer"
                    >
                      <Edit className="size-3" />
                    </button>
                    <button
                      type="button"
                      title={`Delete ${g.name}`}
                      onClick={() => setTopicConfirmDelete(g)}
                      className="size-6 rounded text-muted-foreground hover:text-rose-500 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </li>
              );
            })}

            {countsByTopic.ungrouped > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => setSelectedTopicId('ungrouped')}
                  className={cn(
                    'w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer',
                    selectedTopicId === 'ungrouped'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold border-l-2 border-amber-500'
                      : 'text-amber-600 dark:text-amber-400 hover:bg-surface-sunken/35'
                  )}
                >
                  <span>Ungrouped</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {countsByTopic.ungrouped}
                  </span>
                </button>
              </li>
            )}
          </ul>

          {groups.length === 0 && (
            <p className="p-4 text-[11px] font-mono text-muted-foreground">
              Create your first interview topic to start organizing flashcards.
            </p>
          )}
        </aside>

        {/* Right Deck Pane */}
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              {activeTopicName}{' '}
              <span className="font-mono text-xs font-normal text-muted-foreground ml-1">
                ({filteredQuestions.length})
              </span>
            </h2>
            {selectedTopicId !== 'all' && selectedTopicId !== 'ungrouped' && (
              <button
                type="button"
                onClick={() => openCreateCard(selectedTopicId)}
                className="text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="size-3" /> Add card to deck
              </button>
            )}
          </div>

          <DataTable
            data={filteredQuestions}
            columns={columns}
            getRowId={(row) => row._id}
            loading={isLoading}
            error={error}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search flashcards…"
            exportFilename={`flashcards-${activeTopicName.toLowerCase().replace(/\s+/g, '-')}`}
            emptyTitle="No flashcards in this view"
            emptyDescription="Add a card manually or use Bulk Import to populate this topic quickly."
            emptyIcon={MessageSquareText}
            filters={
              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface-sunken/40 px-3 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70 cursor-pointer"
              >
                <option value="all">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            }
            bulkActions={(ids, clear) => (
              <>
                <select
                  value={bulkMoveTopicId}
                  onChange={(e) => setBulkMoveTopicId(e.target.value)}
                  className="h-7 rounded border border-border bg-card px-2 text-xs text-foreground"
                >
                  <option value="">Move to topic…</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                {bulkMoveTopicId && (
                  <button
                    type="button"
                    disabled={bulkUpdateMutation.isPending}
                    onClick={() =>
                      bulkUpdateMutation.mutate(
                        { ids, subjectId: bulkMoveTopicId },
                        { onSuccess: clear }
                      )
                    }
                    className="h-7 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Move
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBulkConfirm({ ids, clear })}
                  className="h-7 px-2.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </>
            )}
            rowActions={(row) => (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  title="Edit card"
                  onClick={() => openEditCard(row)}
                  className="size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-sunken inline-flex items-center justify-center cursor-pointer"
                >
                  <Edit className="size-3.5" />
                </button>
                <button
                  type="button"
                  title="Duplicate card"
                  onClick={() => duplicateCardMutation.mutate(row)}
                  className="size-8 rounded-md text-muted-foreground hover:text-emerald-500 hover:bg-surface-sunken inline-flex items-center justify-center cursor-pointer"
                >
                  <Copy className="size-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete card"
                  onClick={() => setConfirmingCard(row)}
                  className="size-8 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-surface-sunken inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            )}
            pageSize={15}
          />
        </div>
      </div>

      {/* Create / Edit Card SlideOver */}
      <SlideOver
        open={cardDrawerOpen}
        onOpenChange={(open) => {
          setCardDrawerOpen(open);
          if (!open) resetCardForm();
        }}
        title={editingCard ? 'Edit Flashcard' : 'New Flashcard'}
        description="Assign to a dedicated interview topic and author a Markdown model answer."
        width="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCardDrawerOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saveCardMutation.isPending || !formQuestion.trim() || !formSubjectId}
              onClick={() => saveCardMutation.mutate()}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saveCardMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              <span>{editingCard ? 'Save Changes' : 'Create Card'}</span>
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className={labelClassName}>Topic Deck *</label>
              <select
                value={formSubjectId}
                onChange={(e) => setFormSubjectId(e.target.value)}
                className={`${fieldClassName} cursor-pointer`}
              >
                <option value="" disabled>
                  Select topic…
                </option>
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={labelClassName}>Difficulty</label>
              <select
                value={formDifficulty}
                onChange={(e) => setFormDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                className={`${fieldClassName} cursor-pointer`}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>Question *</label>
            <input
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              placeholder="e.g. Explain how virtual memory and paging work."
              className={fieldClassName}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className={labelClassName}>Company Tags (Comma-separated)</label>
              <input
                value={formCompanyTags}
                onChange={(e) => setFormCompanyTags(e.target.value)}
                placeholder="Google, Amazon"
                className={fieldClassName}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelClassName}>Topic Tags (Comma-separated)</label>
              <input
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="Memory, OS, Paging"
                className={fieldClassName}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>Key Takeaway Bullets (1 per line)</label>
            <textarea
              rows={3}
              value={formKeyPoints}
              onChange={(e) => setFormKeyPoints(e.target.value)}
              placeholder={'Key point 1\nKey point 2'}
              className="w-full p-3 rounded-md border border-border bg-surface-sunken/40 font-mono text-xs text-foreground focus:outline-none focus:border-emerald-500/70 resize-y"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-4 border-b border-border pb-2 text-xs">
              <button
                type="button"
                onClick={() => setAnswerTab('edit')}
                className={cn(
                  'pb-1 font-medium cursor-pointer border-b-2 transition-colors',
                  answerTab === 'edit'
                    ? 'border-emerald-500 text-foreground font-semibold'
                    : 'border-transparent text-muted-foreground'
                )}
              >
                Answer Markdown
              </button>
              <button
                type="button"
                onClick={() => setAnswerTab('preview')}
                className={cn(
                  'pb-1 font-medium cursor-pointer border-b-2 transition-colors',
                  answerTab === 'preview'
                    ? 'border-emerald-500 text-foreground font-semibold'
                    : 'border-transparent text-muted-foreground'
                )}
              >
                Preview
              </button>
            </div>

            {answerTab === 'edit' ? (
              <textarea
                rows={10}
                value={formAnswer}
                onChange={(e) => setFormAnswer(e.target.value)}
                placeholder="Write a clear model answer with trade-offs and examples…"
                className="w-full p-3 rounded-md border border-border bg-surface-sunken/40 font-mono text-xs text-foreground focus:outline-none focus:border-emerald-500/70 resize-y"
              />
            ) : (
              <div className="p-4 rounded-md border border-border bg-background min-h-[220px]">
                <MarkdownView content={formAnswer || 'No answer written yet.'} />
              </div>
            )}
          </div>
        </div>
      </SlideOver>

      {/* Create / Edit Topic SlideOver */}
      <SlideOver
        open={topicDrawerOpen}
        onOpenChange={(open) => {
          setTopicDrawerOpen(open);
          if (!open) setEditingTopic(null);
        }}
        title={editingTopic ? `Edit Topic: ${editingTopic.name}` : 'New Flashcard Topic'}
        description="Topics created here appear exclusively inside /interview."
        width="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTopicDrawerOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saveTopicMutation.isPending || !topicName.trim()}
              onClick={() => saveTopicMutation.mutate()}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {saveTopicMutation.isPending
                ? 'Saving...'
                : editingTopic
                  ? 'Update Topic'
                  : 'Create Topic'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className={labelClassName}>Topic Name *</label>
            <input
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              placeholder="e.g. System Design Drills"
              className={fieldClassName}
            />
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>Description (Optional)</label>
            <textarea
              rows={3}
              value={topicDescription}
              onChange={(e) => setTopicDescription(e.target.value)}
              placeholder="Short description shown on the /interview card…"
              className="w-full p-3 rounded-md border border-border bg-surface-sunken/40 text-xs text-foreground focus:outline-none focus:border-emerald-500/70 resize-none"
            />
          </div>
        </div>
      </SlideOver>

      {/* Bulk Import Drawer (JSON / CSV) */}
      <SlideOver
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Bulk Import Flashcards"
        description="Paste a JSON array or CSV rows (question,difficulty,answer,keyPoints|sep,companyTags|sep,tags|sep)."
        width="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                bulkImportMutation.isPending ||
                !importTopicId ||
                parsedImport.items.length === 0 ||
                Boolean(parsedImport.error)
              }
              onClick={() => bulkImportMutation.mutate()}
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {bulkImportMutation.isPending
                ? 'Importing...'
                : `Import ${parsedImport.items.length} Cards`}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className={labelClassName}>Target Topic Deck *</label>
            <select
              value={importTopicId}
              onChange={(e) => setImportTopicId(e.target.value)}
              className={`${fieldClassName} cursor-pointer`}
            >
              {groups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className={labelClassName}>JSON Array or CSV Data</label>
            <textarea
              rows={11}
              value={importRaw}
              onChange={(e) => setImportRaw(e.target.value)}
              placeholder={`[\n  {\n    "question": "What is a deadlock?",\n    "difficulty": "Medium",\n    "keyPoints": ["Mutual exclusion", "Hold and wait", "No preemption", "Circular wait"],\n    "answer": "A deadlock occurs when two or more processes block indefinitely...",\n    "companyTags": ["Amazon", "Microsoft"]\n  }\n]`}
              className="w-full p-3.5 rounded-md border border-border bg-surface-sunken/40 font-mono text-xs text-foreground focus:outline-none focus:border-emerald-500/70 resize-y"
            />
          </div>

          {parsedImport.error && (
            <p className="text-xs font-mono text-rose-500">{parsedImport.error}</p>
          )}

          {parsedImport.items.length > 0 && !parsedImport.error && (
            <div className="border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-border bg-surface-sunken/30 text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
                Preview · {parsedImport.items.length} valid cards
              </div>
              <ul className="divide-y divide-border max-h-48 overflow-y-auto text-xs">
                {parsedImport.items.slice(0, 8).map((item, idx) => (
                  <li key={idx} className="px-4 py-2 flex items-center justify-between gap-3">
                    <span className="truncate text-foreground">{item.question}</span>
                    <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                      {item.difficulty}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(topicConfirmDelete)}
        onOpenChange={(open) => !open && setTopicConfirmDelete(null)}
        itemName={topicConfirmDelete?.name ?? 'this topic'}
        action="delete"
        pending={deleteTopicMutation.isPending}
        onConfirm={() => topicConfirmDelete && deleteTopicMutation.mutate(topicConfirmDelete._id)}
      />

      <ConfirmDialog
        open={Boolean(confirmingCard)}
        onOpenChange={(open) => !open && setConfirmingCard(null)}
        itemName={confirmingCard?.question ?? 'this flashcard'}
        action="delete"
        pending={deleteCardMutation.isPending}
        onConfirm={() => confirmingCard && deleteCardMutation.mutate(confirmingCard._id)}
      />

      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        onOpenChange={(open) => !open && setBulkConfirm(null)}
        itemName={`${bulkConfirm?.ids.length ?? 0} flashcards`}
        action="delete"
        confirmLabel="Yes, delete all"
        pending={bulkDeleteMutation.isPending}
        onConfirm={() => bulkConfirm && bulkDeleteMutation.mutate(bulkConfirm.ids)}
      />
    </div>
  );
}
