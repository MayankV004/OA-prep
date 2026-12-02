import { queryOptions } from '@tanstack/react-query';
import { pricingApi } from '@/lib/api/pricing';
import { queryKeys, STALE_TIMES } from '@/lib/query-keys';

export const pricingQueries = {
  plans: () =>
    queryOptions({
      queryKey: queryKeys.pricing.plans(),
      queryFn: () => pricingApi.getPlans(),
      staleTime: STALE_TIMES.shared,
    }),
};
