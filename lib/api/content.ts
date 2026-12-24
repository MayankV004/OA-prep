import { apiFetch } from './client';
import type { FlashcardStatus, InterviewQuestion, StatsApiResponse } from '@/types/interview';

export const groupsApi = {
  listByKind: <T = unknown[]>(kind: 'subject' | 'advanced' | 'interview') =>
    apiFetch<T>(`/api/groups?kind=${kind}`),

  detail: <T = unknown>(slugOrId: string) =>
    apiFetch<T>(`/api/groups/${encodeURIComponent(slugOrId)}`),
};

export const topicsApi = {
  listByGroup: <T = unknown>(groupId: string) =>
    apiFetch<T>(`/api/topics?groupId=${encodeURIComponent(groupId)}`),

  detail: <T = unknown>(topicId: string) =>
    apiFetch<T>(`/api/topics/${encodeURIComponent(topicId)}`),
};

export const questionsApi = {
  listBySubject: (subjectId: string) =>
    apiFetch<InterviewQuestion[]>(`/api/questions?subjectId=${encodeURIComponent(subjectId)}`),

  stats: () => apiFetch<StatsApiResponse>('/api/questions/stats'),

  updateProgress: (
    questionId: string,
    payload: { confidence?: number; status?: FlashcardStatus; bookmarked?: boolean }
  ) =>
    apiFetch<unknown>(`/api/questions/${encodeURIComponent(questionId)}/progress`, {
      method: 'POST',
      json: payload,
    }),

  create: (payload: {
    subjectId: string;
    question: string;
    answer: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    companyTags: string[];
    tags: string[];
    keyPoints: string[];
  }) =>
    apiFetch<unknown>('/api/questions', {
      method: 'POST',
      json: payload,
    }),
};

export const searchApi = {
  search: <T = unknown[]>(q: string, kind: string = 'all', limit: number = 20) =>
    apiFetch<T>(
      `/api/search?q=${encodeURIComponent(q)}&kind=${encodeURIComponent(kind)}&scope=me&limit=${limit}`
    ),
};
