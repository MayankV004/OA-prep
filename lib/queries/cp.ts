import { queryOptions } from '@tanstack/react-query';
import { cpApi } from '@/lib/api/cp';
import { queryKeys, STALE_TIMES } from '@/lib/query-keys';

export const cpQueries = {
  contests: <T = unknown>(platform: string = 'all') =>
    queryOptions({
      queryKey: queryKeys.contests.list(platform),
      queryFn: () => cpApi.listContests<T>(platform),
      staleTime: STALE_TIMES.shared,
    }),

  performance: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.cp.performance(),
      queryFn: () => cpApi.getPerformance<T>(),
      staleTime: STALE_TIMES.userFast,
    }),

  handles: <T = unknown>() =>
    queryOptions({
      queryKey: ['cpHandles'] as const,
      queryFn: () => cpApi.getHandles<T>(),
      staleTime: STALE_TIMES.userFast,
    }),

  subscription: <T = unknown>() =>
    queryOptions({
      queryKey: ['contestSubscription'] as const,
      queryFn: () => cpApi.getContestSubscription<T>(),
      staleTime: STALE_TIMES.userFast,
    }),
};
