import { queryOptions } from '@tanstack/react-query';
import { profileApi } from '@/lib/api/profile';
import { queryKeys, STALE_TIMES } from '@/lib/query-keys';

export const profileQueries = {
  me: <T = unknown>() =>
    queryOptions({
      queryKey: queryKeys.profile.me(),
      queryFn: () => profileApi.get<T>(),
      staleTime: STALE_TIMES.userFast,
    }),
};
