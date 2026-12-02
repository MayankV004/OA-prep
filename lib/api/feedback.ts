import { apiFetch } from './client';
import type { FeedbackSeverity, FeedbackType } from '@/types/feedback';

export interface FeedbackStatusResponse {
  usedToday: number;
  limitToday: number;
  remainingToday: number;
  submissions: unknown[];
}

export interface SubmitFeedbackPayload {
  type: FeedbackType;
  title: string;
  description: string;
  category?: string;
  severity?: FeedbackSeverity;
  email?: string;
  name?: string;
  pageUrl?: string;
}

export const feedbackApi = {
  getStatus: () =>
    apiFetch<FeedbackStatusResponse>('/api/feedback', { redirectOn401: false }),

  submit: (payload: SubmitFeedbackPayload) =>
    apiFetch<{ success: boolean; remainingToday?: number }>('/api/feedback', {
      method: 'POST',
      json: payload,
      redirectOn401: false,
    }),
};
