import { queryOptions } from '@tanstack/react-query';
import { authApi } from '@/lib/api/auth';
import { queryKeys } from '@/lib/query-keys';

export const authQueries = {
  invite: <T = unknown>(token: string) =>
    queryOptions({
      queryKey: queryKeys.auth.invite(token),
      queryFn: () => authApi.getInvite<T>(token),
      retry: false,
      enabled: Boolean(token),
    }),
};
