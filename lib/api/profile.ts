import { apiFetch } from './client';

export const profileApi = {
  get: <T = unknown>() => apiFetch<T>('/api/profile'),

  update: <T = unknown>(payload: {
    name?: string;
    phone?: string;
    image?: string;
    bio?: string;
    college?: string;
    github?: string;
    linkedin?: string;
    portfolio?: string;
  }) =>
    apiFetch<T>('/api/profile', {
      method: 'PATCH',
      json: payload,
    }),
};
