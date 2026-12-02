import { apiFetch } from './client';

export const authApi = {
  getInvite: <T = unknown>(token: string) =>
    apiFetch<T>(`/api/invites/${encodeURIComponent(token)}`, {
      redirectOn401: false,
    }),

  acceptInvite: <T = unknown>(token: string, password: string) =>
    apiFetch<T>(`/api/invites/${encodeURIComponent(token)}/accept`, {
      method: 'POST',
      json: { password },
      redirectOn401: false,
    }),

  sendOtp: (payload: { email: string; name?: string }) =>
    apiFetch<{ success: boolean; message?: string }>('/api/auth/otp/send', {
      method: 'POST',
      json: payload,
      redirectOn401: false,
    }),

  verifyOtp: (payload: { email: string; otp: string }) =>
    apiFetch<{ success: boolean; message?: string }>('/api/auth/otp/verify', {
      method: 'POST',
      json: payload,
      redirectOn401: false,
    }),
};
