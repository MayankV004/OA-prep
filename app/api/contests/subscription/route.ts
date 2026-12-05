import { NextRequest } from 'next/server';
import { withAuth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { User } from '@/models/user';
import { ContestSubscription } from '@/models/contestSubscription';
import { Contest } from '@/models/contest';
import { ContestAlertLog } from '@/models/contestAlertLog';
import { sendContestAlertEmail } from '@/lib/email';
import { generateGoogleCalendarUrl } from '@/lib/contests/calendar';
import { env } from '@/lib/config';
import { logger } from '@/lib/telemetry/logger';
import mongoose from 'mongoose';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/rate-limit';

const subscriptionSchema = z.object({
  enabled: z.boolean().optional(),
  platforms: z.array(z.enum(['leetcode', 'codeforces', 'codechef', 'atcoder', 'hackerearth'])).optional(),
  leadTimes: z.array(z.enum(['24h', '2h', '30m'])).optional(),
  weeklyDigest: z.boolean().optional(),
  timezone: z.string().optional(),
  action: z.enum(['save', 'test']).optional(),
});

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId, role }) => {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const user = await User.findById(uid).lean();
    if (!user) throw { status: 404, message: 'User not found' };

    const existingSub = await ContestSubscription.findOne({ userId: uid }).lean();

    const subView = existingSub ?? {
      userId: uid,
      email: user.email,
      enabled: true,
      platforms: ['leetcode', 'codeforces', 'codechef', 'atcoder'],
      leadTimes: ['2h', '30m'],
      weeklyDigest: true,
      timezone: 'Asia/Kolkata',
    };

    return {
      subscription: {
        enabled: subView.enabled ?? true,
        platforms: subView.platforms || ['leetcode', 'codeforces', 'codechef', 'atcoder'],
        leadTimes: subView.leadTimes || ['2h', '30m'],
        weeklyDigest: subView.weeklyDigest ?? true,
        timezone: subView.timezone || 'Asia/Kolkata',
        email: subView.email || user.email,
        isAdmin: role === 'admin',
      },
    };
  });
}

export async function POST(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const body = await req.json().catch(() => ({}));
    const parsed = subscriptionSchema.parse(body);

    const user = await User.findById(uid).lean();
    if (!user) throw { status: 404, message: 'User not found' };

    let sub = await ContestSubscription.findOne({ userId: uid });
    if (!sub) {
      sub = new ContestSubscription({
        userId: uid,
        email: user.email,
        enabled: true,
        platforms: ['leetcode', 'codeforces', 'codechef', 'atcoder'],
        leadTimes: ['2h', '30m'],
        weeklyDigest: true,
        timezone: 'Asia/Kolkata',
      });
    }

    // Handle "Send Test Alert" action (Available for all authenticated subscribers)
    if (parsed.action === 'test') {
      const rl = await checkRateLimit(req, {
        keyPrefix: `contest-test:${userId}`,
        max: 3,
        windowMs: 60 * 60 * 1000,
      });
      if (!rl.success) {
        throw {
          status: 429,
          message: 'Rate limit exceeded: Maximum 3 test emails allowed per hour. Please try again later.',
        };
      }

      const appUrl = env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const unsubscribeUrl = `${appUrl}/api/contests/unsubscribe?token=${sub.unsubscribeToken}`;

      // Pick an upcoming or sample contest
      const dbContest = await Contest.findOne({ status: 'UPCOMING' }).sort({ startTime: 1 }).lean();
      const dummyStart = new Date(Date.now() + 2 * 3600 * 1000);
      const dummyEnd = new Date(Date.now() + 3.5 * 3600 * 1000);
      const contest = dbContest ?? {
        _id: new mongoose.Types.ObjectId(),
        name: 'LeetCode Weekly Contest 438',
        platform: 'leetcode' as const,
        url: 'https://leetcode.com/contest/weekly-contest-438',
        startTime: dummyStart,
        endTime: dummyEnd,
        durationSeconds: 5400,
      };

      const calUrl = generateGoogleCalendarUrl({
        title: contest.name,
        description: `Contest on ${contest.platform.toUpperCase()}`,
        url: contest.url,
        startTime: contest.startTime,
        endTime: contest.endTime,
        platform: contest.platform,
      });

      const userTz = sub.timezone || 'Asia/Kolkata';
      const formattedDate = new Intl.DateTimeFormat('en-US', {
        dateStyle: 'full',
        timeStyle: 'short',
        timeZone: userTz,
      }).format(new Date(contest.startTime));

      const formattedUtc =
        new Intl.DateTimeFormat('en-US', {
          timeStyle: 'short',
          timeZone: 'UTC',
        }).format(new Date(contest.startTime)) + ' UTC';

      try {
        const emailResult = await sendContestAlertEmail({
          to: user.email,
          userName: user.name,
          platform: contest.platform,
          contestName: `[TEST ALERT] ${contest.name}`,
          contestUrl: contest.url,
          startTimeFormatted: `${formattedDate} (${userTz})`,
          startTimeUtc: formattedUtc,
          durationFormatted: `${Math.round((contest.durationSeconds || 5400) / 60)} minutes`,
          startsInLabel: 'Starts in 2 hours',
          googleCalendarUrl: calUrl,
          unsubscribeUrl,
          preferencesUrl: `${appUrl}/cp/contests`,
          practiceUrl: `${appUrl}/cp`,
        });

        const parsedEmailResult = emailResult as { data?: { id?: string }; id?: string } | null;
        const emailId = parsedEmailResult?.data?.id || parsedEmailResult?.id;

        // Record test alert log
        try {
          await ContestAlertLog.create({
            userId: uid,
            contestId: contest._id,
            leadTime: 'test',
            sentAt: new Date(),
            status: 'SENT',
            emailId,
          });
        } catch {
          // Ignore duplicate if test log already recorded
        }

        return {
          success: true,
          message: `Verification test email sent to ${user.email}. Check your inbox or spam folder!`,
          emailId,
        };
      } catch (err: unknown) {
        logger.error('[Contest Test Alert] Failed to send email', {
          error: err instanceof Error ? err.message : String(err),
        });
        throw {
          status: 500,
          message: `Failed to dispatch test email: ${err instanceof Error ? err.message : 'Email provider error'}`,
        };
      }
    }

    // Save preferences
    if (parsed.enabled !== undefined) sub.enabled = parsed.enabled;
    if (parsed.platforms !== undefined) sub.platforms = parsed.platforms;
    if (parsed.leadTimes !== undefined) sub.leadTimes = parsed.leadTimes;
    if (parsed.weeklyDigest !== undefined) sub.weeklyDigest = parsed.weeklyDigest;
    if (parsed.timezone !== undefined) sub.timezone = parsed.timezone;

    await sub.save();

    return {
      success: true,
      subscription: {
        enabled: sub.enabled,
        platforms: sub.platforms,
        leadTimes: sub.leadTimes,
        weeklyDigest: sub.weeklyDigest,
        timezone: sub.timezone,
        email: sub.email,
      },
    };
  });
}
