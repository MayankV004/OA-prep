import { apiFetch } from './client';

export const adminApi = {
  // ── Overview & Settings ───────────────────────────────────────────────────
  getOverview: <T = unknown>() => apiFetch<T>('/api/admin/overview'),
  getSettings: <T = unknown>() => apiFetch<T>('/api/admin/settings'),
  saveSettings: <T = unknown>(payload: Record<string, unknown>) =>
    apiFetch<T>('/api/admin/settings', { method: 'PATCH', json: payload }),

  // ── Users ─────────────────────────────────────────────────────────────────
  listUsers: <T = unknown>(params?: { search?: string; limit?: number }) => {
    const sp = new URLSearchParams();
    if (params?.limit) sp.set('limit', String(params.limit));
    if (params?.search) sp.set('q', params.search);
    return apiFetch<T>(`/api/admin/users?${sp}`);
  },
  getUser: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/users/${encodeURIComponent(id)}`),
  setUserRole: <T = unknown>(id: string, role: 'admin' | 'user') =>
    apiFetch<T>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      json: { role },
    }),
  setUserDisabled: <T = unknown>(id: string, disabled: boolean) =>
    apiFetch<T>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: { disabled },
    }),
  deleteUser: <T = unknown>(id: string, wipe?: boolean) =>
    apiFetch<T>(`/api/admin/users/${encodeURIComponent(id)}${wipe ? '?wipe=true' : ''}`, {
      method: 'DELETE',
    }),
  updateUserProfile: <T = unknown>(id: string, payload: Record<string, unknown>) =>
    apiFetch<T>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: payload,
    }),

  // ── Invites ───────────────────────────────────────────────────────────────
  listInvites: <T = unknown>(status: string, limit: number = 50) =>
    apiFetch<T>(`/api/admin/invites?status=${encodeURIComponent(status)}&limit=${limit}`),
  createInvite: <T = unknown>(payload: { email: string; name?: string; role: string }) =>
    apiFetch<T>('/api/admin/invites', { method: 'POST', json: payload }),
  resendInvite: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/invites/${encodeURIComponent(id)}`, { method: 'POST' }),
  revokeInvite: (id: string) =>
    apiFetch<void>(`/api/admin/invites/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // ── Activity & Feedback & Runner ──────────────────────────────────────────
  listActivity: <T = unknown>(filters?: { kind?: string; from?: string; to?: string; q?: string }) => {
    const sp = new URLSearchParams({ limit: '100' });
    if (filters?.kind) sp.set('kind', filters.kind);
    if (filters?.from) sp.set('from', filters.from);
    if (filters?.to) sp.set('to', filters.to);
    if (filters?.q) sp.set('q', filters.q);
    return apiFetch<T>(`/api/admin/activity?${sp}`);
  },
  listFeedback: <T = unknown>(filters?: { type?: string; status?: string; search?: string }) => {
    const sp = new URLSearchParams({ limit: '100' });
    if (filters?.type && filters.type !== 'all') sp.set('type', filters.type);
    if (filters?.status && filters.status !== 'all') sp.set('status', filters.status);
    if (filters?.search) sp.set('search', filters.search);
    return apiFetch<T>(`/api/admin/feedback?${sp}`);
  },
  updateFeedback: <T = unknown>(id: string, payload: { status: string; adminNotes?: string }) =>
    apiFetch<T>(`/api/admin/feedback/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: payload,
    }),
  bulkUpdateFeedback: <T = unknown>(payload: { ids: string[]; status: string; adminNotes?: string }) =>
    apiFetch<T>('/api/admin/feedback', {
      method: 'PATCH',
      json: payload,
    }),
  getRunnerTelemetry: <T = unknown>() => apiFetch<T>('/api/admin/system/runner'),
  benchmarkRunner: <T = unknown>(payload: { language: string; code: string }) =>
    apiFetch<T>('/api/admin/system/runner', { method: 'POST', json: payload }),

  // ── Billing, Pricing, Promos ──────────────────────────────────────────────
  getBilling: <T = unknown>(plan?: string) => {
    const sp = new URLSearchParams();
    if (plan && plan !== 'all') sp.set('plan', plan);
    return apiFetch<T>(`/api/admin/billing?${sp}`);
  },
  grantSubscription: <T = unknown>(payload: {
    userId: string;
    action: 'grant' | 'revoke';
    plan?: string;
    durationDays?: number;
  }) => apiFetch<T>('/api/admin/billing', { method: 'POST', json: payload }),
  getPricing: <T = unknown>() => apiFetch<T>('/api/admin/pricing'),
  savePricingPlan: <T = unknown>(plan: unknown) =>
    apiFetch<T>('/api/admin/pricing', { method: 'PUT', json: plan }),
  listPromos: <T = unknown>(filters?: { search?: string; status?: string }) => {
    const sp = new URLSearchParams();
    if (filters?.search) sp.set('q', filters.search);
    if (filters?.status && filters.status !== 'all') sp.set('status', filters.status);
    return apiFetch<T>(`/api/admin/promos?${sp}`);
  },
  createPromo: <T = unknown>(payload: unknown) =>
    apiFetch<T>('/api/admin/promos', { method: 'POST', json: payload }),
  togglePromo: <T = unknown>(id: string, isActive: boolean) =>
    apiFetch<T>(`/api/admin/promos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      json: { isActive },
    }),
  updatePromo: <T = unknown>(id: string, payload: Record<string, unknown>) =>
    apiFetch<T>(`/api/admin/promos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      json: payload,
    }),
  deletePromo: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/promos/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // ── Taxonomies ────────────────────────────────────────────────────────────
  listTaxonomies: <T = unknown>(kind?: string) =>
    apiFetch<T>(
      !kind || kind === 'all'
        ? '/api/admin/taxonomies'
        : `/api/admin/taxonomies?kind=${encodeURIComponent(kind)}`
    ),
  createTaxonomy: <T = unknown>(payload: { name: string; kind: string }) =>
    apiFetch<T>('/api/admin/taxonomies', { method: 'POST', json: payload }),
  updateTaxonomy: <T = unknown>(id: string, patch: Record<string, unknown>) =>
    apiFetch<T>(`/api/admin/taxonomies/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: patch,
    }),
  archiveTaxonomy: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/taxonomies/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  bulkArchiveTaxonomies: <T = unknown>(ids: string[]) =>
    apiFetch<T>('/api/admin/taxonomies/bulk', { method: 'DELETE', json: { ids } }),

  // ── Proctoring ────────────────────────────────────────────────────────────
  listProctoring: <T = unknown>(filters?: { verdict?: string; search?: string }) => {
    const sp = new URLSearchParams({ limit: '100' });
    if (filters?.verdict && filters.verdict !== 'all') sp.set('verdict', filters.verdict);
    if (filters?.search) sp.set('search', filters.search);
    return apiFetch<T>(`/api/admin/proctoring?${sp}`);
  },
  getProctoringSession: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/proctoring/${encodeURIComponent(id)}`),
  adjudicateProctoring: <T = unknown>(
    id: string,
    payload: { integrityVerdict: string; adminNotes: string }
  ) =>
    apiFetch<T>(`/api/admin/proctoring/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: payload,
    }),

  // ── Content: Assessments ──────────────────────────────────────────────────
  listAssessments: <T = unknown>(filters?: {
    search?: string;
    difficulty?: string;
    pro?: string;
  }) => {
    const sp = new URLSearchParams();
    if (filters?.search) sp.set('q', filters.search);
    if (filters?.difficulty && filters.difficulty !== 'all') sp.set('difficulty', filters.difficulty);
    if (filters?.pro === 'pro') sp.set('isProOnly', 'true');
    if (filters?.pro === 'free') sp.set('isProOnly', 'false');
    return apiFetch<T>(`/api/admin/assessments?${sp}`);
  },
  getAssessment: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/assessments/${encodeURIComponent(id)}`),
  saveAssessment: <T = unknown>(id: string | null, payload: unknown) =>
    apiFetch<T>(
      id ? `/api/admin/assessments/${encodeURIComponent(id)}` : '/api/admin/assessments',
      { method: id ? 'PUT' : 'POST', json: payload }
    ),
  deleteAssessment: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/assessments/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // ── Content: Cheatsheets, Questions, Problems, Non-Standard ───────────────
  listCheatsheets: <T = unknown>(search?: string) => {
    const sp = new URLSearchParams({ limit: '50' });
    if (search) sp.set('q', search);
    return apiFetch<T>(`/api/admin/content/cheatsheets?${sp}`);
  },
  listQuestions: <T = unknown>(search?: string) => {
    const sp = new URLSearchParams({ limit: '100' });
    if (search) sp.set('q', search);
    return apiFetch<T>(`/api/admin/content/questions?${sp}`);
  },
  createQuestion: <T = unknown>(payload: Record<string, unknown>) =>
    apiFetch<T>('/api/questions', { method: 'POST', json: payload }),
  updateQuestion: <T = unknown>(id: string, payload: Record<string, unknown>) =>
    apiFetch<T>(`/api/questions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: payload,
    }),
  bulkImportQuestions: <T = unknown>(payload: { subjectId: string; items: unknown[] }) =>
    apiFetch<T>('/api/admin/questions/bulk', { method: 'POST', json: payload }),
  bulkUpdateQuestions: <T = unknown>(payload: {
    ids: string[];
    subjectId?: string;
    difficulty?: string;
  }) => apiFetch<T>('/api/admin/questions/bulk', { method: 'PATCH', json: payload }),
  bulkDeleteQuestions: <T = unknown>(ids: string[]) =>
    apiFetch<T>('/api/admin/questions/bulk', { method: 'DELETE', json: { ids } }),
  deleteQuestion: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/questions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listProblems: <T = unknown>(filters?: { search?: string; kind?: string; pattern?: string }) => {
    const sp = new URLSearchParams({ limit: 'all' });
    if (filters?.search) sp.set('q', filters.search);
    if (filters?.kind && filters.kind !== 'all') sp.set('kind', filters.kind);
    if (filters?.pattern && filters.pattern !== 'all') sp.set('pattern', filters.pattern);
    return apiFetch<T>(`/api/admin/content/problems?${sp}`);
  },
  listNonStandard: <T = unknown>(filters?: {
    search?: string;
    bucket?: string;
    difficulty?: string;
  }) => {
    const sp = new URLSearchParams();
    if (filters?.search) sp.set('q', filters.search);
    if (filters?.bucket && filters.bucket !== 'all') sp.set('bucket', filters.bucket);
    if (filters?.difficulty && filters.difficulty !== 'all') sp.set('difficulty', filters.difficulty);
    return apiFetch<T>(`/api/admin/content/non-standard?${sp}`);
  },
  saveNonStandard: <T = unknown>(editingId: string | null, payload: Record<string, unknown>) =>
    apiFetch<T>('/api/admin/content/non-standard', {
      method: editingId ? 'PATCH' : 'POST',
      json: editingId ? { id: editingId, ...payload } : payload,
    }),
  deleteNonStandard: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/admin/content/non-standard?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // ── Content: Topics & Groups & Upload ─────────────────────────────────────
  listGroups: <T = unknown>(kind?: string) =>
    apiFetch<T>(kind ? `/api/groups?kind=${encodeURIComponent(kind)}` : '/api/groups', {
      cache: 'no-store',
    }),
  saveGroup: <T = unknown>(
    payload: { id?: string; name: string; slug?: string; kind?: string; description?: string }
  ) => {
    const isEdit = Boolean(payload.id);
    return apiFetch<T>(
      isEdit ? `/api/groups/${encodeURIComponent(payload.id!)}` : '/api/groups',
      {
        method: isEdit ? 'PATCH' : 'POST',
        json: isEdit ? payload : { ...payload, kind: payload.kind || 'subject' },
      }
    );
  },
  deleteGroup: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/groups/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listTopics: <T = unknown>(search?: string) =>
    apiFetch<T>(
      search
        ? `/api/admin/content/topics?q=${encodeURIComponent(search)}`
        : '/api/admin/content/topics',
      { cache: 'no-store' }
    ),
  saveTopic: <T = unknown>(payload: { id?: string; title: string; groupId: string; body: string }) => {
    const isEdit = Boolean(payload.id);
    return apiFetch<T>(
      isEdit ? `/api/topics/${encodeURIComponent(payload.id!)}` : '/api/admin/content/topics',
      { method: isEdit ? 'PUT' : 'POST', json: payload }
    );
  },
  deleteTopic: <T = unknown>(id: string) =>
    apiFetch<T>(`/api/topics/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  uploadFile: <T = { url: string }>(file: File) => {
    const body = new FormData();
    body.append('file', file);
    return apiFetch<T>('/api/upload', { method: 'POST', body });
  },

  // ── Content: Patterns, Variations, Pattern Problems ───────────────────────
  listPatterns: <T = unknown>() => apiFetch<T>('/api/admin/content/patterns'),
  getPattern: <T = unknown>(slug: string) =>
    apiFetch<T>(`/api/admin/content/patterns/${encodeURIComponent(slug)}`),
  createPattern: <T = unknown>(payload: unknown) =>
    apiFetch<T>('/api/admin/content/patterns', { method: 'POST', json: payload }),
  updatePattern: <T = unknown>(slug: string, payload: unknown) =>
    apiFetch<T>(`/api/admin/content/patterns/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      json: payload,
    }),
  deletePattern: <T = unknown>(slug: string) =>
    apiFetch<T>(`/api/admin/content/patterns/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
  bulkDeletePatterns: <T = unknown>(slugs: string[]) =>
    apiFetch<T>('/api/admin/content/patterns/bulk', { method: 'DELETE', json: { slugs } }),
  wipePatterns: <T = unknown>() =>
    apiFetch<T>('/api/admin/content/patterns/wipe', {
      method: 'DELETE',
      headers: { 'x-confirm-wipe': 'DELETE_ALL_PATTERNS' },
    }),
  addVariation: <T = unknown>(slug: string, payload: unknown) =>
    apiFetch<T>(`/api/admin/content/patterns/${encodeURIComponent(slug)}/variations`, {
      method: 'POST',
      json: payload,
    }),
  updateVariation: <T = unknown>(slug: string, variationId: string, payload: unknown) =>
    apiFetch<T>(
      `/api/admin/content/patterns/${encodeURIComponent(slug)}/variations/${encodeURIComponent(variationId)}`,
      { method: 'PUT', json: payload }
    ),
  deleteVariation: <T = unknown>(slug: string, variationId: string) =>
    apiFetch<T>(
      `/api/admin/content/patterns/${encodeURIComponent(slug)}/variations/${encodeURIComponent(variationId)}`,
      { method: 'DELETE' }
    ),
  addVariationProblem: <T = unknown>(slug: string, variationId: string, payload: unknown) =>
    apiFetch<T>(
      `/api/admin/content/patterns/${encodeURIComponent(slug)}/variations/${encodeURIComponent(variationId)}/problems`,
      { method: 'POST', json: payload }
    ),
  updateVariationProblem: <T = unknown>(slug: string, variationId: string, payload: unknown) =>
    apiFetch<T>(
      `/api/admin/content/patterns/${encodeURIComponent(slug)}/variations/${encodeURIComponent(variationId)}/problems`,
      { method: 'PUT', json: payload }
    ),
  deleteVariationProblem: <T = unknown>(slug: string, variationId: string, problemId: string) =>
    apiFetch<T>(
      `/api/admin/content/patterns/${encodeURIComponent(slug)}/variations/${encodeURIComponent(variationId)}/problems?problemId=${encodeURIComponent(problemId)}`,
      { method: 'DELETE' }
    ),
};
