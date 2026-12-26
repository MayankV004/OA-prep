/**
 * Centralized TanStack Query key factory.
 *
 * Use these instead of inline string arrays so that:
 *  1. TypeScript catches key typos at compile time
 *  2. Cache invalidation is reliable — one rename updates all usages
 *  3. Key shape is visible at a glance
 *
 * Usage:
 *   queryKey: queryKeys.cheatsheets.all()
 *   queryClient.invalidateQueries({ queryKey: queryKeys.cheatsheets.all() })
 */
export const queryKeys = {
  // ── Public / shared data ──────────────────────────────────────────────────
  stats: {
    /** Landing page stats — patternCount, variationCount, problemCount */
    global: () => ['stats', 'global'] as const,
  },

  // ── Cheatsheets ───────────────────────────────────────────────────────────
  cheatsheets: {
    all: (params?: { tag?: string; subjectId?: string }) =>
      params && Object.values(params).some((v) => v != null)
        ? (['cheatsheets', params] as const)
        : (['cheatsheets'] as const),
    detail: (slug: string) => ['cheatsheets', slug] as const,
  },

  // ── Topics ────────────────────────────────────────────────────────────────
  topics: {
    all: () => ['topics'] as const,
    detail: (id: string) => ['topics', id] as const,
  },

  // ── Questions & Flashcards ────────────────────────────────────────────────
  questions: {
    list: (filters?: Record<string, string | number | boolean | undefined>) => ['questions', filters ?? {}] as const,
    stats: (subjectId?: string) => ['questions', 'stats', subjectId ?? 'all'] as const,
    detail: (id: string) => ['questions', 'detail', id] as const,
  },

  // ── Problems (per-user, per-kind) ─────────────────────────────────────────
  problems: {
    list: (kind: string, filters?: Record<string, string | undefined>) =>
      ['problems', kind, filters ?? {}] as const,
    detail: (id: string) => ['problems', 'detail', id] as const,
  },

  // ── Progress ──────────────────────────────────────────────────────────────
  progress: {
    /** Per-kind completion stats (total vs completed per group) */
    stats: (kind: string) => ['progress', 'stats', kind] as const,
    /** Set of completed problem IDs for a given kind */
    ids: (kind: string) => ['progress', 'ids', kind] as const,
  },

  // ── Dashboard ─────────────────────────────────────────────────────────────
  dashboard: {
    stats: (userId: string) => ['dashboard', 'stats', userId] as const,
  },

  // ── Focus & Productivity ──────────────────────────────────────────────────
  focus: {
    summary: () => ['focus', 'summary'] as const,
    settings: () => ['focus', 'settings'] as const,
    milestones: () => ['focus', 'milestones'] as const,
    leaderboard: (scope: string = 'global', week: string = 'current') =>
      ['focus', 'leaderboard', scope, week] as const,
  },

  // ── Patterns / Taxonomy (admin-seeded, rarely changes) ───────────────────
  patterns: {
    all: () => ['patterns'] as const,
  },
  groups: {
    byKind: (kind: string) => ['groups', kind] as const,
    detail: (slugOrId: string) => ['group', slugOrId] as const,
  },
  taxonomies: {
    all: () => ['taxonomies'] as const,
    byKind: (kind: string) => ['taxonomies', kind] as const,
  },

  // ── Contests & CP ─────────────────────────────────────────────────────────
  contests: {
    list: (platform: string = 'all') => ['contests', platform] as const,
  },
  cp: {
    performance: () => ['cpPerformance'] as const,
    handles: () => ['userCpHandles'] as const,
    subscription: () => ['contestSubscription'] as const,
  },
  auth: {
    invite: (token: string) => ['invite', token] as const,
  },

  // ── Pricing & Plans ───────────────────────────────────────────────────────
  pricing: {
    plans: () => ['pricing', 'plans'] as const,
  },

  // ── OA Assessments ────────────────────────────────────────────────────────
  oa: {
    assessments: () => ['oa', 'assessments'] as const,
    detail: (slug: string) => ['oa', slug] as const,
    submission: (submissionId: string) => ['oa', 'submission', submissionId] as const,
  },

  // ── Search & Feedback & Profile ──────────────────────────────────────────
  search: {
    query: (q: string, kind: string = 'all') => ['search', q, kind] as const,
  },
  feedback: {
    status: () => ['feedback', 'status'] as const,
  },
  profile: {
    me: () => ['userProfile'] as const,
    activity: (page: number = 1) => ['activity', page] as const,
  },

  // ── Admin ─────────────────────────────────────────────────────────────────
  admin: {
    overview: () => ['admin', 'overview'] as const,
    settings: () => ['admin', 'settings'] as const,
    users: (search?: string) =>
      search !== undefined ? (['admin', 'users', search] as const) : (['admin', 'users'] as const),
    userDetail: (id: string) => ['admin', 'users', id] as const,
    invites: (status?: string) =>
      status !== undefined ? (['admin', 'invites', status] as const) : (['admin', 'invites'] as const),
    activity: (filters?: { kind?: string; from?: string; to?: string; q?: string }) =>
      filters !== undefined ? (['admin', 'activity', filters] as const) : (['admin', 'activity'] as const),
    metrics: () => ['admin', 'metrics'] as const,
    billing: (plan?: string) =>
      plan !== undefined ? (['admin', 'billing', plan] as const) : (['admin', 'billing'] as const),
    pricing: () => ['admin', 'pricing'] as const,
    promos: (filters?: { search?: string; status?: string }) =>
      filters !== undefined ? (['admin', 'promos', filters] as const) : (['admin', 'promos'] as const),
    assessments: (filters?: { search?: string; difficulty?: string; pro?: string }) =>
      filters !== undefined
        ? (['admin', 'assessments', filters] as const)
        : (['admin', 'assessments'] as const),
    assessmentDetail: (id: string) => ['admin', 'assessment', id] as const,
    patterns: () => ['admin', 'patterns'] as const,
    patternDetail: (slug: string) => ['admin', 'patterns', slug] as const,
    content: (type: string) => ['admin', 'content', type] as const,
    groups: () => ['admin', 'groups'] as const,
    topics: (search?: string) =>
      search !== undefined ? (['admin', 'topics', search] as const) : (['admin', 'topics'] as const),
    questions: (search?: string) =>
      search !== undefined ? (['admin', 'questions', search] as const) : (['admin', 'questions'] as const),
    cheatsheets: (search?: string) =>
      search !== undefined ? (['admin', 'cheatsheets', search] as const) : (['admin', 'cheatsheets'] as const),
    problems: (filters?: { search?: string; kind?: string; pattern?: string }) =>
      filters !== undefined ? (['admin', 'problems', filters] as const) : (['admin', 'problems'] as const),
    nonStandard: (filters?: { search?: string; bucket?: string; difficulty?: string }) =>
      filters !== undefined
        ? (['admin', 'non-standard', filters] as const)
        : (['admin', 'non-standard'] as const),
    taxonomies: (kind?: string) =>
      kind !== undefined ? (['admin', 'taxonomies', kind] as const) : (['admin', 'taxonomies'] as const),
    feedback: (filters?: { type?: string; status?: string; search?: string }) =>
      filters !== undefined ? (['admin', 'feedback', filters] as const) : (['admin', 'feedback'] as const),
    proctoring: (filters?: { verdict?: string; search?: string }) =>
      filters !== undefined ? (['admin', 'proctoring', filters] as const) : (['admin', 'proctoring'] as const),
    proctoringDetail: (id: string) => ['admin', 'proctoring', id] as const,
    runner: () => ['admin', 'runner'] as const,
  },
} as const;

/**
 * Per-query staleTime values (milliseconds).
 * Import and use inline: staleTime: STALE_TIMES.cheatsheets
 */
export const STALE_TIMES = {
  /** Data that almost never changes (admin-seeded) */
  static: 15 * 60 * 1000,     // 15 minutes
  /** Shared content that changes occasionally */
  shared: 5 * 60 * 1000,      // 5 minutes
  /** User data that changes when user interacts */
  userSlow: 2 * 60 * 1000,    // 2 minutes
  /** User data the user may have just mutated */
  userFast: 30 * 1000,        // 30 seconds
  /** Always re-fetch (sessions, critical state) */
  realtime: 0,
} as const;
