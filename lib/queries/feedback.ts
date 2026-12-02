import { queryOptions } from '@tanstack/react-query';
import { feedbackApi } from '@/lib/api/feedback';
import { queryKeys, STALE_TIMES } from '@/lib/query-keys';

export const feedbackQueries = {
  status: () =>
    queryOptions({
      queryKey: queryKeys.feedback.status(),
      queryFn: () => feedbackApi.getStatus(),
      staleTime: STALE_TIMES.userFast,
    }),
};
