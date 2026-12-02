import { queryOptions } from '@tanstack/react-query';
import { oaApi } from '@/lib/api/oa';
import { queryKeys, STALE_TIMES } from '@/lib/query-keys';

export const oaQueries = {
  assessments: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.oa.assessments(),
      queryFn: () => oaApi.listAssessments<T>(),
      staleTime: STALE_TIMES.shared,
    }),

  detail: <T = unknown>(slug: string) =>
    queryOptions({
      queryKey: queryKeys.oa.detail(slug),
      queryFn: () => oaApi.getAssessment<T>(slug),
      staleTime: STALE_TIMES.userFast,
      enabled: Boolean(slug),
    }),

  submission: <T = unknown>(submissionId: string) =>
    queryOptions({
      queryKey: queryKeys.oa.submission(submissionId),
      queryFn: () => oaApi.getSubmissionReport<T>(submissionId),
      staleTime: STALE_TIMES.shared,
      enabled: Boolean(submissionId),
    }),
};
