'use client';

import { useCallback, useMemo, useReducer, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { questionsApi } from '@/lib/api/content';
import { groupQueries, questionQueries } from '@/lib/queries/content';
import type { FlashcardStatus, QuestionDifficulty } from '@/types/interview';

export interface SubjectGroup {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface AddQuestionFormState {
  isOpen: boolean;
  question: string;
  difficulty: QuestionDifficulty;
  companyTags: string;
  keyPoints: string;
  answer: string;
  tags: string;
}

type AddFormAction =
  | { type: 'OPEN' }
  | { type: 'CLOSE' }
  | { type: 'RESET_AND_CLOSE' }
  | { type: 'SET_FIELD'; field: keyof Omit<AddQuestionFormState, 'isOpen'>; value: string };

const INITIAL_ADD_FORM: AddQuestionFormState = {
  isOpen: false,
  question: '',
  difficulty: 'Medium',
  companyTags: '',
  keyPoints: '',
  answer: '',
  tags: '',
};

function addFormReducer(
  state: AddQuestionFormState,
  action: AddFormAction
): AddQuestionFormState {
  switch (action.type) {
    case 'OPEN':
      return { ...state, isOpen: true };
    case 'CLOSE':
      return { ...state, isOpen: false };
    case 'RESET_AND_CLOSE':
      return INITIAL_ADD_FORM;
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
  }
}

export function useInterviewSubject(slug: string) {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const initialMode = searchParams?.get('mode') === 'list' ? 'list' : 'deck';
  const [viewMode, setViewMode] = useState<'deck' | 'list'>(initialMode);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState<'all' | 'due' | 'bookmarked'>('all');
  const [isDrillMode, setIsDrillMode] = useState(false);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [addForm, dispatchAddForm] = useReducer(addFormReducer, INITIAL_ADD_FORM);

  const { data: groups = [] } = useQuery(groupQueries.byKind<SubjectGroup[]>('interview'));
  const group = groups.find((g) => g.slug === slug);

  const { data: questions = [], isLoading } = useQuery(
    questionQueries.bySubject(group?._id || slug)
  );

  const invalidateQuestions = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['questions'] });
    queryClient.invalidateQueries({ queryKey: ['questions', 'stats'] });
  }, [queryClient]);

  const rateMutation = useMutation({
    mutationFn: ({
      questionId,
      confidence,
      status,
    }: {
      questionId: string;
      confidence: number;
      status?: FlashcardStatus;
    }) => questionsApi.updateProgress(questionId, { confidence, status }),
    onSuccess: invalidateQuestions,
  });

  const bookmarkMutation = useMutation({
    mutationFn: ({ questionId, bookmarked }: { questionId: string; bookmarked: boolean }) =>
      questionsApi.updateProgress(questionId, { bookmarked }),
    onSuccess: invalidateQuestions,
  });

  const createMutation = useMutation({
    mutationFn: (payload: {
      question: string;
      answer: string;
      subjectId: string;
      difficulty: QuestionDifficulty;
      companyTags: string[];
      tags: string[];
      keyPoints: string[];
    }) => questionsApi.create(payload),
    onSuccess: () => {
      invalidateQuestions();
      dispatchAddForm({ type: 'RESET_AND_CLOSE' });
      toast.success('Interview question added successfully');
    },
    onError: () => {
      toast.error('Failed to add question. Please try again.');
    },
  });

  const handleRateCard = async (
    questionId: string,
    confidence: number,
    status?: FlashcardStatus
  ) => {
    await rateMutation.mutateAsync({ questionId, confidence, status });
  };

  const handleToggleBookmark = async (questionId: string, currentBookmarked: boolean) => {
    const next = !currentBookmarked;
    await bookmarkMutation.mutateAsync({ questionId, bookmarked: next });
    toast.success(next ? 'Starred card' : 'Removed from starred');
  };

  const handleQuickStatus = async (questionId: string, status: FlashcardStatus) => {
    await rateMutation.mutateAsync({
      questionId,
      confidence: status === 'mastered' ? 4 : 2,
      status,
    });
    toast.success(`Marked as ${status}`);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!group?._id || !addForm.question.trim()) return;

    const tagsArray = addForm.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const companyArray = addForm.companyTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const keyPointsArray = addForm.keyPoints
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean);

    createMutation.mutate({
      subjectId: group._id,
      question: addForm.question.trim(),
      answer: addForm.answer.trim(),
      difficulty: addForm.difficulty,
      companyTags: companyArray,
      tags: tagsArray,
      keyPoints: keyPointsArray,
    });
  };

  const allTags = useMemo(() => {
    const set = new Set<string>();
    questions.forEach((q) => q.tags?.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const now = new Date();
    return questions.filter((q) => {
      const matchesSearch =
        !searchQuery.trim() ||
        q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.answer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.companyTags?.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesDifficulty = !selectedDifficulty || q.difficulty === selectedDifficulty;
      const matchesTag = !selectedTag || (q.tags && q.tags.includes(selectedTag));

      let matchesScope = true;
      if (scopeFilter === 'bookmarked') {
        matchesScope = Boolean(q.bookmarked);
      } else if (scopeFilter === 'due') {
        if (q.status === 'unseen') matchesScope = true;
        else if (q.status === 'mastered') matchesScope = false;
        else if (!q.nextReviewAt) matchesScope = true;
        else matchesScope = new Date(q.nextReviewAt) <= now;
      }

      return matchesSearch && matchesDifficulty && matchesTag && matchesScope;
    });
  }, [questions, searchQuery, selectedDifficulty, selectedTag, scopeFilter]);

  const toggleAll = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    if (expand) {
      filteredQuestions.forEach((q) => {
        next[q._id] = true;
      });
    }
    setOpenIds(next);
  };

  const handleToggleCard = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedDifficulty(null);
    setSelectedTag(null);
    setScopeFilter('all');
  };

  const masteredCount = questions.filter((q) => q.status === 'mastered').length;
  const masteryPct =
    questions.length > 0 ? Math.round((masteredCount / questions.length) * 100) : 0;

  return {
    group,
    questions,
    isLoading,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    selectedDifficulty,
    setSelectedDifficulty,
    selectedTag,
    setSelectedTag,
    scopeFilter,
    setScopeFilter,
    isDrillMode,
    setIsDrillMode,
    openIds,
    allTags,
    filteredQuestions,
    masteredCount,
    masteryPct,
    addForm,
    isCreating: createMutation.isPending,
    openAddDialog: () => dispatchAddForm({ type: 'OPEN' }),
    setAddDialogOpen: (open: boolean) =>
      dispatchAddForm({ type: open ? 'OPEN' : 'CLOSE' }),
    setAddField: (field: keyof Omit<AddQuestionFormState, 'isOpen'>, value: string) =>
      dispatchAddForm({ type: 'SET_FIELD', field, value }),
    handleRateCard,
    handleToggleBookmark,
    handleQuickStatus,
    handleAddSubmit,
    toggleAll,
    handleToggleCard,
    clearFilters,
  };
}
