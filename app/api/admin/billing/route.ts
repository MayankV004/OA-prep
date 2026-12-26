import { NextRequest } from 'next/server';
import { withRole } from '@/lib/auth';
import { dbConnect } from '@/lib/db';
import { Subscription, type PlanType } from '@/models/subscription';
import { PromoCode } from '@/models/promoCode';
import { recordActivity } from '@/lib/activity';
import { getDynamicPlans } from '@/lib/payments/pricingService';
import { type CheckoutPlanKey } from '@/lib/payments/types';
import { format } from 'date-fns';
import mongoose from 'mongoose';
import { z } from 'zod';

const grantProSchema = z.object({
  userId: z.string().min(1),
  action: z.enum(['grant', 'revoke']),
  plan: z.enum(['pro_monthly', 'pro_annual', 'oa_pass', 'free']).optional().default('pro_monthly'),
  durationDays: z.number().min(1).max(3650).optional().default(30),
});

export async function GET(req: NextRequest) {
  return withRole(req, 'admin', async () => {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const planFilter = searchParams.get('plan') || 'all';

    // Aggregate counts
    const now = new Date();
    const activeSubFilter = {
      status: 'active',
      plan: { $ne: 'free' },
      currentPeriodEnd: { $gt: now },
    };

    interface SubLeanDoc {
      _id: unknown;
      userId?: { _id?: unknown; name?: string; email?: string } | unknown;
      plan: string;
      status: string;
      provider?: string;
      currentPeriodStart?: Date;
      currentPeriodEnd?: Date;
      cancelAtPeriodEnd?: boolean;
      aiCreditsQuota?: number;
      aiCreditsUsed?: number;
      createdAt?: Date;
      updatedAt?: Date;
      metadata?: {
        currency?: string;
        paidAmount?: number;
        paidPriceUsd?: number;
        promoCode?: string;
        grantedByAdmin?: boolean;
      };
    }

    const [
      totalActiveSubscribers,
      proMonthlyCount,
      proAnnualCount,
      oaPassCount,
      totalPromos,
      promoAgg,
      allPaidSubs,
      dynamicPlans,
    ] = await Promise.all([
      Subscription.countDocuments(activeSubFilter),
      Subscription.countDocuments({ ...activeSubFilter, plan: 'pro_monthly' }),
      Subscription.countDocuments({ ...activeSubFilter, plan: 'pro_annual' }),
      Subscription.countDocuments({ ...activeSubFilter, plan: 'oa_pass' }),
      PromoCode.countDocuments(),
      PromoCode.aggregate([
        {
          $group: {
            _id: null,
            totalRedemptions: { $sum: '$redemptionCount' },
          },
        },
      ]),
      Subscription.find({ plan: { $ne: 'free' } }).lean<SubLeanDoc[]>(),
      getDynamicPlans(),
    ]);

    const totalRedemptions = promoAgg[0]?.totalRedemptions || 0;

    // Calculate total revenue and MRR separated by currency (never mix INR & USD)
    let totalRevenueUsd = 0;
    let totalRevenueInr = 0;
    const days = 30;
    const revenueUsdByDay: Record<string, number> = {};
    const revenueInrByDay: Record<string, number> = {};
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (days - 1));

    let preWindowUsd = 0;
    let preWindowInr = 0;

    for (const sub of allPaidSubs) {
      const planKey = sub.plan as CheckoutPlanKey;
      const defaultUsd = dynamicPlans[planKey]?.priceUsd ?? (sub.plan === 'pro_annual' ? 119 : sub.plan === 'oa_pass' ? 39 : 19);
      const defaultInr = dynamicPlans[planKey]?.priceInr ?? (sub.plan === 'pro_annual' ? 999 : sub.plan === 'oa_pass' ? 299 : 199);
      const currency = sub.metadata?.currency === 'INR' ? 'INR' : 'USD';
      const paidPrice =
        currency === 'INR'
          ? typeof sub.metadata?.paidAmount === 'number'
            ? sub.metadata.paidAmount
            : defaultInr
          : typeof sub.metadata?.paidAmount === 'number'
            ? sub.metadata.paidAmount
            : typeof sub.metadata?.paidPriceUsd === 'number'
              ? sub.metadata.paidPriceUsd
              : defaultUsd;

      const subDate = new Date(sub.createdAt || now);
      const dateKey = format(subDate, 'yyyy-MM-dd');

      if (currency === 'INR') {
        totalRevenueInr += paidPrice;
        if (subDate < startDate) {
          preWindowInr += paidPrice;
        } else {
          revenueInrByDay[dateKey] = (revenueInrByDay[dateKey] || 0) + paidPrice;
        }
      } else {
        totalRevenueUsd += paidPrice;
        if (subDate < startDate) {
          preWindowUsd += paidPrice;
        } else {
          revenueUsdByDay[dateKey] = (revenueUsdByDay[dateKey] || 0) + paidPrice;
        }
      }
    }

    const proMonthlyUsd = dynamicPlans.pro_monthly?.priceUsd ?? 19;
    const proAnnualUsd = dynamicPlans.pro_annual?.priceUsd ?? 119;
    const proMonthlyInr = dynamicPlans.pro_monthly?.priceInr ?? 199;
    const proAnnualInr = dynamicPlans.pro_annual?.priceInr ?? 999;
    const mrrUsd = Math.round(proMonthlyCount * proMonthlyUsd + proAnnualCount * (proAnnualUsd / 12));
    const mrrInr = Math.round(proMonthlyCount * proMonthlyInr + proAnnualCount * (proAnnualInr / 12));

    // Generate 30-day cumulative and daily revenue progression per currency
    let runningUsd = preWindowUsd;
    let runningInr = preWindowInr;
    const revenueTrend = [];

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = format(d, 'yyyy-MM-dd');
      const dayUsd = revenueUsdByDay[key] || 0;
      const dayInr = revenueInrByDay[key] || 0;
      runningUsd += dayUsd;
      runningInr += dayInr;

      revenueTrend.push({
        date: key,
        revenue: dayUsd,
        cumulativeRevenue: runningUsd,
        revenueInr: dayInr,
        cumulativeRevenueInr: runningInr,
      });
    }

    // Fetch subscription rows
    const listQuery: Record<string, string> = {};
    if (planFilter !== 'all') {
      listQuery.plan = planFilter;
    }

    const subscriptions = await Subscription.find(listQuery)
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate('userId', 'name email')
      .lean<SubLeanDoc[]>();

    const rows = subscriptions.map((sub) => {
      const populatedUser =
        sub.userId && typeof sub.userId === 'object' && 'email' in sub.userId
          ? (sub.userId as { _id?: unknown; name?: string; email?: string })
          : null;
      return {
        _id: String(sub._id),
        userId: populatedUser ? String(populatedUser._id || '') : sub.userId ? String(sub.userId) : null,
        userName: populatedUser?.name || 'Unknown User',
        userEmail: populatedUser?.email || '—',
        plan: sub.plan,
        status: sub.status,
        provider: sub.provider,
        currentPeriodStart: sub.currentPeriodStart,
        currentPeriodEnd: sub.currentPeriodEnd,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        aiCreditsQuota: sub.aiCreditsQuota,
        aiCreditsUsed: sub.aiCreditsUsed,
        promoCode: sub.metadata?.promoCode || null,
        paidAmount: sub.metadata?.paidAmount ?? sub.metadata?.paidPriceUsd ?? null,
        currency: sub.metadata?.currency === 'INR' ? 'INR' : sub.metadata?.currency === 'USD' ? 'USD' : null,
        grantedByAdmin: Boolean(sub.metadata?.grantedByAdmin),
        updatedAt: sub.updatedAt,
      };
    });

    return {
      stats: {
        totalActiveSubscribers,
        proMonthlyCount,
        proAnnualCount,
        oaPassCount,
        totalPromos,
        totalRedemptions,
        totalRevenueUsd,
        totalRevenueInr,
        mrrUsd,
        mrrInr,
        revenueTrend,
      },
      data: rows,
    };
  });
}

export async function POST(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId: adminId }) => {
    await dbConnect();

    const body = await req.json();
    const { userId, action, plan, durationDays } = grantProSchema.parse(body);

    const targetObjectId = mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;

    const now = new Date();

    if (action === 'revoke') {
      const updated = await Subscription.findOneAndUpdate(
        { userId: targetObjectId },
        {
          $set: {
            plan: 'free',
            status: 'canceled',
            currentPeriodEnd: now,
            cancelAtPeriodEnd: false,
            metadata: {
              revokedByAdmin: true,
              revokedAt: now,
              adminId,
            },
          },
        },
        { returnDocument: 'after' }
      );

      recordActivity({
        actorId: adminId,
        targetUserId: userId,
        kind: 'subscription_upgraded',
        entity: {
          type: 'subscription',
          id: userId,
          title: 'Subscription Revoked by Admin',
        },
      });

      return { success: true, message: 'Pro access revoked.', subscription: updated };
    }

    // Action: grant
    const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const credits = plan === 'pro_annual' ? 1500 : plan === 'oa_pass' ? 250 : 100;

    const updated = await Subscription.findOneAndUpdate(
      { userId: targetObjectId },
      {
        $set: {
          userId: targetObjectId,
          plan: plan as PlanType,
          status: 'active',
          provider: 'mock',
          customerId: `admin_granted_${userId}`,
          subscriptionId: `admin_grant_${Date.now()}`,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
          aiCreditsQuota: credits,
          aiCreditsUsed: 0,
          metadata: {
            grantedByAdmin: true,
            grantedAt: now,
            durationDays,
            adminId,
          },
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    recordActivity({
      actorId: adminId,
      targetUserId: userId,
      kind: 'subscription_upgraded',
      entity: {
        type: 'subscription',
        id: userId,
        title: `Pro Access (${plan}) Granted by Admin`,
      },
    });

    return {
      success: true,
      message: `Pro access (${plan}) granted for ${durationDays} days.`,
      subscription: updated,
    };
  });
}
