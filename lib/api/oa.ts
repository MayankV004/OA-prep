import { apiFetch } from './client';

export const oaApi = {
  listAssessments: <T = unknown>() =>
    apiFetch<T>('/api/oa/assessments', { redirectOn401: false }),

  getAssessment: <T = unknown>(slug: string) =>
    apiFetch<T>(`/api/oa/assessments/${encodeURIComponent(slug)}`, { redirectOn401: false }),

  startAssessment: <T = unknown>(slug: string, retake: boolean = false) =>
    apiFetch<T>(`/api/oa/assessments/${encodeURIComponent(slug)}/start`, {
      method: 'POST',
      json: retake ? { retake: true } : {},
    }),

  executeCode: <T = unknown>(payload: Record<string, unknown>) =>
    apiFetch<T>('/api/oa/execute', {
      method: 'POST',
      json: payload,
    }),

  submitAssessment: <T = unknown>(slug: string, payload: Record<string, unknown>) =>
    apiFetch<T>(`/api/oa/assessments/${encodeURIComponent(slug)}/submit`, {
      method: 'POST',
      json: payload,
    }),

  getSubmissionReport: <T = unknown>(submissionId: string) =>
    apiFetch<T>(`/api/oa/submissions/${encodeURIComponent(submissionId)}`),
};
