import { queryOptions } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/admin';
import { queryKeys } from '@/lib/query-keys';

export const adminQueries = {
  overview: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.admin.overview(),
      queryFn: () => adminApi.getOverview<T>(),
    }),

  settings: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.admin.settings(),
      queryFn: () => adminApi.getSettings<T>(),
    }),

  users: <T = unknown>(search: string = '', limit: number = 100) =>
    queryOptions({
      queryKey: queryKeys.admin.users(search),
      queryFn: () => adminApi.listUsers<T>({ search, limit }),
    }),

  userDetail: <T = unknown>(id: string) =>
    queryOptions({
      queryKey: queryKeys.admin.userDetail(id),
      queryFn: () => adminApi.getUser<T>(id),
      enabled: Boolean(id),
    }),

  invites: <T = unknown>(status: string) =>
    queryOptions({
      queryKey: queryKeys.admin.invites(status),
      queryFn: () => adminApi.listInvites<T>(status),
    }),

  activity: <T = unknown>(filters: { kind?: string; from?: string; to?: string; q?: string }) =>
    queryOptions({
      queryKey: queryKeys.admin.activity(filters),
      queryFn: () => adminApi.listActivity<T>(filters),
    }),

  feedback: <T = unknown>(filters: { type?: string; status?: string; search?: string }) =>
    queryOptions({
      queryKey: queryKeys.admin.feedback(filters),
      queryFn: () => adminApi.listFeedback<T>(filters),
    }),

  runner: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.admin.runner(),
      queryFn: () => adminApi.getRunnerTelemetry<T>(),
    }),

  billing: <T = unknown>(plan: string = 'all') =>
    queryOptions({
      queryKey: queryKeys.admin.billing(plan),
      queryFn: () => adminApi.getBilling<T>(plan),
    }),

  pricing: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.admin.pricing(),
      queryFn: () => adminApi.getPricing<T>(),
    }),

  promos: <T = unknown>(filters: { search?: string; status?: string }) =>
    queryOptions({
      queryKey: queryKeys.admin.promos(filters),
      queryFn: () => adminApi.listPromos<T>(filters),
    }),

  taxonomies: <T = unknown>(kind: string = 'all') =>
    queryOptions({
      queryKey: queryKeys.admin.taxonomies(kind),
      queryFn: () => adminApi.listTaxonomies<T>(kind),
    }),

  proctoring: <T = unknown>(filters: { verdict?: string; search?: string }) =>
    queryOptions({
      queryKey: queryKeys.admin.proctoring(filters),
      queryFn: () => adminApi.listProctoring<T>(filters),
    }),

  proctoringDetail: <T = unknown>(id: string) =>
    queryOptions({
      queryKey: queryKeys.admin.proctoringDetail(id),
      queryFn: () => adminApi.getProctoringSession<T>(id),
      enabled: Boolean(id),
    }),

  assessments: <T = unknown>(filters: { search?: string; difficulty?: string; pro?: string }) =>
    queryOptions({
      queryKey: queryKeys.admin.assessments(filters),
      queryFn: () => adminApi.listAssessments<T>(filters),
    }),

  assessmentDetail: <T = unknown>(id: string, enabled: boolean = true) =>
    queryOptions({
      queryKey: queryKeys.admin.assessmentDetail(id),
      queryFn: () => adminApi.getAssessment<T>(id),
      enabled: enabled && Boolean(id),
    }),

  cheatsheets: <T = unknown>(search: string = '') =>
    queryOptions({
      queryKey: queryKeys.admin.cheatsheets(search),
      queryFn: () => adminApi.listCheatsheets<T>(search),
    }),

  questions: <T = unknown>(search: string = '') =>
    queryOptions({
      queryKey: queryKeys.admin.questions(search),
      queryFn: () => adminApi.listQuestions<T>(search),
    }),

  problems: <T = unknown>(filters: { search?: string; kind?: string; pattern?: string }) =>
    queryOptions({
      queryKey: queryKeys.admin.problems(filters),
      queryFn: () => adminApi.listProblems<T>(filters),
    }),

  nonStandard: <T = unknown>(filters: {
    search?: string;
    bucket?: string;
    difficulty?: string;
  }) =>
    queryOptions({
      queryKey: queryKeys.admin.nonStandard(filters),
      queryFn: () => adminApi.listNonStandard<T>(filters),
    }),

  groups: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.admin.groups(),
      queryFn: () => adminApi.listGroups<T>(),
    }),

  topics: <T = unknown>(search: string = '') =>
    queryOptions({
      queryKey: queryKeys.admin.topics(search),
      queryFn: () => adminApi.listTopics<T>(search),
    }),

  patterns: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.admin.patterns(),
      queryFn: () => adminApi.listPatterns<T>(),
    }),

  patternDetail: <T = unknown>(slug: string, enabled: boolean = true) =>
    queryOptions({
      queryKey: queryKeys.admin.patternDetail(slug),
      queryFn: () => adminApi.getPattern<T>(slug),
      enabled: enabled && Boolean(slug),
    }),
};
