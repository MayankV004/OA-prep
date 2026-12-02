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
    all: () => ['cheatsheets'] as const,
    detail: (slug: string) => ['cheatsheets', slug] as const,
  },

  // ── Topics ────────────────────────────────────────────────────────────────
  topics: {
    all: () => ['topics'] as const,
    detail: (id: string) => ['topics', id] as const,
  },

  // ── Questions & Flashcards ────────────────────────────────────────────────
  questions: {
    list: (filters?: Record<string, any>) => ['questions', filters ?? {}] as const,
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
    users: (search?: string) => ['admin', 'users', search ?? ''] as const,
    userDetail: (id: string) => ['admin', 'users', id] as const,
    invites: () => ['admin', 'invites'] as const,
    activity: (filters?: Record<string, string>) => ['admin', 'activity', filters ?? {}] as const,
    metrics: () => ['admin', 'metrics'] as const,
    billing: (plan?: string) => ['admin', 'billing', plan ?? 'all'] as const,
    pricing: () => ['admin', 'pricing'] as const,
    promos: (filters?: Record<string, string>) => ['admin', 'promos', filters ?? {}] as const,
    assessments: () => ['admin', 'assessments'] as const,
    assessmentDetail: (id: string) => ['admin', 'assessment', id] as const,
    patterns: () => ['admin', 'patterns'] as const,
    patternDetail: (slug: string) => ['admin', 'patterns', slug] as const,
    content: (type: string) => ['admin', 'content', type] as const,
    topics: (groupId?: string) => ['admin', 'topics', groupId ?? 'all'] as const,
    questions: (subjectId?: string) => ['admin', 'questions', subjectId ?? 'all'] as const,
    feedback: () => ['admin', 'feedback'] as const,
    proctoring: () => ['admin', 'proctoring'] as const,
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
