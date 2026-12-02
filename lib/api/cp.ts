import { apiFetch } from './client';

export const cpApi = {
  listContests: <T = unknown>(platform: string = 'all') => {
    const url =
      platform === 'all'
        ? '/api/contests?status=UPCOMING,RUNNING'
        : `/api/contests?platform=${encodeURIComponent(platform)}&status=UPCOMING,RUNNING`;
    return apiFetch<T>(url, { redirectOn401: false });
  },

  syncContests: () =>
    apiFetch<unknown>('/api/cron/contests-sync', { method: 'POST' }),

  scanContestAlerts: () =>
    apiFetch<{ totalDispatched: number; totalEvaluated: number }>(
      '/api/cron/contest-alerts',
      { method: 'POST' }
    ),

  getContestSubscription: <T = unknown>() =>
    apiFetch<T>('/api/contests/subscription'),

  saveContestSubscription: <T = unknown>(payload: Record<string, unknown>) =>
    apiFetch<T>('/api/contests/subscription', {
      method: 'POST',
      json: payload,
    }),

  getPerformance: <T = unknown>() => apiFetch<T>('/api/cp/performance'),

  getHandles: <T = unknown>() => apiFetch<T>('/api/cp/handles'),

  linkHandle: <T = unknown>(payload: { platform: string; handle: string }) =>
    apiFetch<T>('/api/cp/handles', {
      method: 'POST',
      json: payload,
    }),

  unlinkHandle: <T = unknown>(platform: string) =>
    apiFetch<T>(`/api/cp/handles?platform=${encodeURIComponent(platform)}`, {
      method: 'DELETE',
    }),
};
