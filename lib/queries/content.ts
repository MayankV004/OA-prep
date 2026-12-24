import { queryOptions } from '@tanstack/react-query';
import { groupsApi, questionsApi, searchApi, topicsApi } from '@/lib/api/content';
import { queryKeys, STALE_TIMES } from '@/lib/query-keys';

export const groupQueries = {
  byKind: <T = unknown[]>(kind: 'subject' | 'advanced' | 'interview') =>
    queryOptions({
      queryKey: queryKeys.groups.byKind(kind),
      queryFn: () => groupsApi.listByKind<T>(kind),
      staleTime: STALE_TIMES.static,
    }),

  detail: <T = unknown>(slugOrId: string) =>
    queryOptions({
      queryKey: queryKeys.groups.detail(slugOrId),
      queryFn: () => groupsApi.detail<T>(slugOrId),
      staleTime: STALE_TIMES.shared,
      enabled: Boolean(slugOrId),
    }),
};

export const topicQueries = {
  byGroup: <T = unknown>(groupId: string) =>
    queryOptions({
      queryKey: ['topics', groupId] as const,
      queryFn: () => topicsApi.listByGroup<T>(groupId),
      staleTime: STALE_TIMES.shared,
      enabled: Boolean(groupId),
    }),

  detail: <T = unknown>(topicId: string) =>
    queryOptions({
      queryKey: ['topic', topicId] as const,
      queryFn: () => topicsApi.detail<T>(topicId),
      staleTime: STALE_TIMES.shared,
      enabled: Boolean(topicId),
    }),
};

export const questionQueries = {
  bySubject: (subjectId: string) =>
    queryOptions({
      queryKey: queryKeys.questions.list({ subjectId }),
      queryFn: () => questionsApi.listBySubject(subjectId),
      staleTime: STALE_TIMES.userFast,
      enabled: Boolean(subjectId),
    }),

  stats: () =>
    queryOptions({
      queryKey: queryKeys.questions.stats(),
      queryFn: () => questionsApi.stats(),
      staleTime: STALE_TIMES.userFast,
    }),
};

export const searchQueries = {
  search: <T = unknown[]>(q: string, kind: string = 'all', limit: number = 20) =>
    queryOptions({
      queryKey: queryKeys.search.query(q, kind),
      queryFn: () => searchApi.search<T>(q, kind, limit),
      enabled: q.trim().length >= 2,
      staleTime: STALE_TIMES.userFast,
    }),
};
