import { apiFetch } from './client';
import type { Problem, ProblemKind, ProblemWritePayload, ProgressGroupStat } from '@/types/problem';

export const problemsApi = {
  /** List problems by kind and optional filters */
  list: (kind: ProblemKind, filters?: Record<string, string | undefined>) => {
    const params = new URLSearchParams({ kind });
    if (filters) {
      Object.entries(filters).forEach(([k, v]) => {
        if (v != null && v !== '') params.append(k, v);
      });
    }
    return apiFetch<Problem[]>(`/api/problems?${params.toString()}`);
  },

  /** Create a problem */
  create: (payload: ProblemWritePayload) =>
    apiFetch<Problem>('/api/problems', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  /** Update problem completion state */
  toggleCompletion: (problemId: string, completed: boolean) =>
    apiFetch<{ problemId: string; completed: boolean }>(`/api/problems/${problemId}/completion`, {
      method: 'PATCH',
      json: { completed },
    }),

  /** Update pattern/DSA progress toggle */
  toggleProgress: (problemId: string, completed: boolean) =>
    apiFetch<unknown>('/api/problems/progress', {
      method: 'POST',
      json: { problemId, completed },
    }),

  /** Get raw progress response (stats + optional lastPracticed) */
  getProgressRaw: <T = ProgressGroupStat[]>(kind: ProblemKind) =>
    apiFetch<T>(`/api/problems/progress?kind=${kind}`),

  /** Get progress breakdown stats for a given kind */
  getProgressStats: async (kind: ProblemKind): Promise<ProgressGroupStat[]> => {
    const data = await apiFetch<ProgressGroupStat[] | { stats: ProgressGroupStat[] }>(
      `/api/problems/progress?kind=${kind}`
    );
    if (Array.isArray(data)) return data;
    if (data && Array.isArray((data as { stats?: ProgressGroupStat[] }).stats)) {
      return (data as { stats: ProgressGroupStat[] }).stats;
    }
    return [];
  },

  /** Get completed problem IDs for a given kind */
  getCompletedIds: (kind: ProblemKind) =>
    apiFetch<string[]>(`/api/problems/progress?kind=${kind}&returnType=ids`),

  /** Get revision problem IDs */
  getRevisionIds: () => apiFetch<string[]>('/api/problems/revision'),

  /** Toggle revision mark or mark revised */
  updateRevision: (payload: { problemId: string; revision?: boolean; action?: 'mark_revised' }) =>
    apiFetch<unknown>('/api/problems/revision', {
      method: 'POST',
      json: payload,
    }),

  /** Get all notes map or single problem note */
  getAllNotes: () => apiFetch<Record<string, string>>('/api/problems/notes'),

  getNote: (problemId: string) =>
    apiFetch<{ userNotes?: string }>(`/api/problems/notes?problemId=${encodeURIComponent(problemId)}`),

  saveNote: (problemId: string, userNotes: string) =>
    apiFetch<{ userNotes?: string; notes?: string }>('/api/problems/notes', {
      method: 'PUT',
      json: { problemId, userNotes },
    }),

  generateAiNotes: (payload: {
    problemId: string;
    problemTitle: string;
    patternTitle: string;
    difficulty: string;
    existingNotes?: string;
  }) =>
    apiFetch<{ notes?: string }>('/api/problems/ai-notes', {
      method: 'POST',
      json: payload,
    }),
};
