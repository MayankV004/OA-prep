import { NextRequest } from 'next/server';
import { format, startOfWeek, subDays, subWeeks } from 'date-fns';
import mongoose from 'mongoose';
import { withRole } from '@/lib/auth';
import dbConnect from '@/lib/db';
import {
  Activity,
  Assessment,
  AssessmentSubmission,
  Cheatsheet,
  Feedback,
  Invite,
  Pattern,
  Problem,
  ProcessedWebhookEvent,
  Question,
  Subscription,
  Topic,
  User,
} from '@/models';
import { getDynamicPlans } from '@/lib/payments/pricingService';
import type { CheckoutPlanKey } from '@/lib/payments/types';

export const dynamic = 'force-dynamic';

const SIGNUP_WEEKS = 8;

async function pingPiston(): Promise<{ status: 'online' | 'offline'; latencyMs: number }> {
  const url = process.env.PISTON_URL || 'http://localhost:2000';
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`${url.replace(/\/+$/, '')}/api/v2/runtimes`, {
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    return { status: res.ok ? 'online' : 'offline', latencyMs: Date.now() - start };
  } catch {
    return { status: 'offline', latencyMs: Date.now() - start };
  }
}

export async function GET(req: NextRequest) {
  return withRole(req, 'admin', async () => {
    const dbStart = Date.now();
    await dbConnect();
    const dbLatencyMs = Date.now() - dbStart;

    const now = new Date();
    const sevenDaysAgo = subDays(now, 7);
    const thirtyDaysAgo = subDays(now, 30);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const oldestWeekStart = startOfWeek(subWeeks(now, SIGNUP_WEEKS - 1), { weekStartsOn: 1 });

    const activeSubFilter = {
      status: 'active',
      plan: { $ne: 'free' },
      currentPeriodEnd: { $gt: now },
    };

    const [
      totalUsers,
      activeUsers,
      disabledUsers,
      adminCount,
      unverifiedUsers,
      newLast7d,
      newLast30d,
      recentUserDates,
      activeSubscribers,
      proMonthlyCount,
      proAnnualCount,
      oaPassCount,
      cancelingCount,
      paidSubs,
      dynamicPlans,
      pendingFeedback,
      highCriticalBugs,
      flaggedSubmissions,
      suspiciousSubmissions,
      totalSubmissions,
      submissionsToday,
      pendingInvites,
      patterns,
      assessments,
      ungroupedQuestions,
      topicsCount,
      cheatsheetsCount,
      nonStandardCount,
      topOaAgg,
      recentActivity,
      recentWebhooks,
      piston,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ disabled: { $ne: true } }),
      User.countDocuments({ disabled: true }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ emailVerified: { $ne: true } }),
      User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      User.find({ createdAt: { $gte: oldestWeekStart } }).select('createdAt').lean<Array<{ createdAt: Date }>>(),
      Subscription.countDocuments(activeSubFilter),
      Subscription.countDocuments({ ...activeSubFilter, plan: 'pro_monthly' }),
      Subscription.countDocuments({ ...activeSubFilter, plan: 'pro_annual' }),
      Subscription.countDocuments({ ...activeSubFilter, plan: 'oa_pass' }),
      Subscription.countDocuments({ ...activeSubFilter, cancelAtPeriodEnd: true }),
      Subscription.find({ plan: { $ne: 'free' } })
        .select('plan status metadata createdAt')
        .lean<
          Array<{
            plan: string;
            metadata?: { currency?: string; paidAmount?: number; paidPriceUsd?: number };
            createdAt?: Date;
          }>
        >(),
      getDynamicPlans(),
      Feedback.countDocuments({ status: 'pending' }),
      Feedback.countDocuments({
        type: 'bug',
        status: 'pending',
        severity: { $in: ['high', 'critical'] },
      }),
      AssessmentSubmission.countDocuments({ integrityVerdict: 'flagged' }),
      AssessmentSubmission.countDocuments({ integrityVerdict: 'suspicious' }),
      AssessmentSubmission.countDocuments({ status: 'completed' }),
      AssessmentSubmission.countDocuments({ createdAt: { $gte: startOfToday } }),
      Invite.countDocuments({ acceptedAt: null, revokedAt: null, expiresAt: { $gt: now } }),
      Pattern.find()
        .select('title slug variations.problems._id')
        .lean<Array<{ title: string; slug: string; variations?: Array<{ problems?: Array<{ _id?: unknown }> }> }>>(),
      Assessment.find()
        .select('title slug company problems.testCases.isHidden')
        .lean<
          Array<{
            _id: mongoose.Types.ObjectId;
            title: string;
            slug: string;
            company: string;
            problems?: Array<{ testCases?: Array<{ isHidden?: boolean }> }>;
          }>
        >(),
      Question.countDocuments({ $or: [{ groupId: { $exists: false } }, { groupId: null }] }),
      Topic.countDocuments(),
      Cheatsheet.countDocuments(),
      Problem.countDocuments({ kind: 'nonstandard' }),
      AssessmentSubmission.aggregate<{
        _id: mongoose.Types.ObjectId;
        attempts: number;
        passedCount: number;
        flaggedCount: number;
      }>([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: '$assessmentId',
            attempts: { $sum: 1 },
            passedCount: { $sum: { $cond: ['$passed', 1, 0] } },
            flaggedCount: { $sum: { $cond: [{ $eq: ['$integrityVerdict', 'flagged'] }, 1, 0] } },
          },
        },
        { $sort: { attempts: -1 } },
        { $limit: 5 },
      ]),
      Activity.find().sort({ createdAt: -1 }).limit(10).lean(),
      ProcessedWebhookEvent.find().sort({ receivedAt: -1 }).limit(8).lean(),
      pingPiston(),
    ]);

    // Real 8-week signup series across ALL users
    const signupBuckets = Array.from({ length: SIGNUP_WEEKS }, (_, i) => {
      const start = startOfWeek(subWeeks(now, SIGNUP_WEEKS - 1 - i), { weekStartsOn: 1 });
      return { key: start.getTime(), label: format(start, 'MMM d'), count: 0 };
    });
    for (const u of recentUserDates) {
      if (!u.createdAt) continue;
      const bucketKey = startOfWeek(new Date(u.createdAt), { weekStartsOn: 1 }).getTime();
      const bucket = signupBuckets.find((b) => b.key === bucketKey);
      if (bucket) bucket.count += 1;
    }

    // Separate INR & USD revenue totals and MRR (never mix currencies)
    let totalRevenueUsd = 0;
    let totalRevenueInr = 0;
    for (const sub of paidSubs) {
      const planKey = sub.plan as CheckoutPlanKey;
      const currency = sub.metadata?.currency === 'INR' ? 'INR' : 'USD';
      const defaultUsd = dynamicPlans[planKey]?.priceUsd ?? (sub.plan === 'pro_annual' ? 119 : sub.plan === 'oa_pass' ? 39 : 19);
      const defaultInr = dynamicPlans[planKey]?.priceInr ?? (sub.plan === 'pro_annual' ? 999 : sub.plan === 'oa_pass' ? 299 : 199);

      if (currency === 'INR') {
        totalRevenueInr += typeof sub.metadata?.paidAmount === 'number' ? sub.metadata.paidAmount : defaultInr;
      } else {
        totalRevenueUsd +=
          typeof sub.metadata?.paidAmount === 'number'
            ? sub.metadata.paidAmount
            : typeof sub.metadata?.paidPriceUsd === 'number'
              ? sub.metadata.paidPriceUsd
              : defaultUsd;
      }
    }

    const mrrUsd = Math.round(
      proMonthlyCount * (dynamicPlans.pro_monthly?.priceUsd ?? 19) +
        proAnnualCount * ((dynamicPlans.pro_annual?.priceUsd ?? 119) / 12)
    );
    const mrrInr = Math.round(
      proMonthlyCount * (dynamicPlans.pro_monthly?.priceInr ?? 199) +
        proAnnualCount * ((dynamicPlans.pro_annual?.priceInr ?? 999) / 12)
    );

    // Content Health Checks
    const emptyPatterns = patterns
      .filter((p) => {
        const count = (p.variations ?? []).reduce((sum, v) => sum + (v.problems?.length ?? 0), 0);
        return count === 0;
      })
      .map((p) => ({ title: p.title, slug: p.slug }));

    const assessmentsMissingHiddenTests = assessments
      .filter((a) => {
        const problems = a.problems ?? [];
        if (problems.length === 0) return true;
        return problems.some((pr) => !(pr.testCases ?? []).some((tc) => tc.isHidden));
      })
      .map((a) => ({ id: String(a._id), title: a.title, slug: a.slug, company: a.company }));

    // Resolve top OA names
    const assessmentMap = new Map(assessments.map((a) => [String(a._id), a]));
    const topAssessments = topOaAgg.map((row) => {
      const a = assessmentMap.get(String(row._id));
      return {
        id: String(row._id),
        title: a?.title ?? 'Assessment',
        company: a?.company ?? '—',
        slug: a?.slug ?? '',
        attempts: row.attempts,
        passRate: row.attempts > 0 ? Math.round((row.passedCount / row.attempts) * 100) : 0,
        flaggedCount: row.flaggedCount,
      };
    });

    const redisConfigured = Boolean(
      process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    );

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        disabled: disabledUsers,
        admins: adminCount,
        unverified: unverifiedUsers,
        newLast7d,
        newLast30d,
        signupSeries: signupBuckets.map(({ label, count }) => ({ label, count })),
      },
      billing: {
        activeSubscribers,
        proMonthly: proMonthlyCount,
        proAnnual: proAnnualCount,
        oaPass: oaPassCount,
        canceling: cancelingCount,
        totalRevenueUsd,
        totalRevenueInr,
        mrrUsd,
        mrrInr,
        conversionPct: totalUsers > 0 ? Math.round((activeSubscribers / totalUsers) * 1000) / 10 : 0,
      },
      attention: {
        pendingFeedback,
        highCriticalBugs,
        flaggedSubmissions,
        suspiciousSubmissions,
        pendingInvites,
        cancelingSubscriptions: cancelingCount,
        emptyPatternsCount: emptyPatterns.length,
        assessmentsMissingHiddenTestsCount: assessmentsMissingHiddenTests.length,
      },
      assessments: {
        total: assessments.length,
        totalSubmissions,
        submissionsToday,
        topAssessments,
      },
      contentHealth: {
        patternsCount: patterns.length,
        emptyPatterns,
        assessmentsCount: assessments.length,
        assessmentsMissingHiddenTests,
        ungroupedQuestions,
        topicsCount,
        cheatsheetsCount,
        nonStandardCount,
      },
      system: {
        database: { status: 'connected' as const, latencyMs: dbLatencyMs },
        piston,
        redis: { configured: redisConfigured, status: redisConfigured ? ('online' as const) : ('standby' as const) },
      },
      recentActivity,
      recentWebhooks,
    };
  });
}
