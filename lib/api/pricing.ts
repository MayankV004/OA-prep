import { apiFetch } from './client';
import type { CheckoutPlanKey, PaymentCurrency, PlanPricingDetail } from '@/lib/payments/types';

export const pricingApi = {
  getPlans: () =>
    apiFetch<{ success: boolean; plans: Record<CheckoutPlanKey, PlanPricingDetail> }>(
      '/api/pricing',
      { redirectOn401: false }
    ),

  validatePromo: (payload: { code: string; plan: CheckoutPlanKey; currency: PaymentCurrency }) =>
    apiFetch<{
      valid: boolean;
      code: string;
      discountType: 'percentage' | 'fixed';
      discountValue: number;
      currency: PaymentCurrency;
      originalPrice: number;
      discountAmount: number;
      finalPrice: number;
      description?: string;
      message?: string;
    }>('/api/promo/validate', {
      method: 'POST',
      json: payload,
      redirectOn401: false,
    }),
};
