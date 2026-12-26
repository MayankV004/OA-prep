import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { FocusSession, FocusSettings, type IFocusSettings } from '@/models';
import { computeFocusStreak } from '@/lib/focus/scoring';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const uid = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const [settingsDoc, activeSession, recentSessions, historySessions] = await Promise.all([
      FocusSettings.findOne({ userId: uid }).lean<IFocusSettings | null>(),
      FocusSession.findOne({
        userId: uid,
        status: { $in: ['active', 'paused'] },
      })
        .sort({ startedAt: -1 })
        .lean(),
      FocusSession.find({ userId: uid })
        .sort({ startedAt: -1 })
        .limit(10)
        .lean(),
      FocusSession.find({
        userId: uid,
        mode: 'focus',
        startedAt: { $gte: ninetyDaysAgo },
        activeSeconds: { $gt: 0 },
      })
        .select('category activeSeconds status startedAt -_id')
        .lean(),
    ]);

    const minutesByDay = new Map<string, number>();
    const dayCatMap = new Map<
      string,
      { dsa: number; review: number; cs_core: number; oa: number; general: number }
    >();

    let todaySeconds = 0;
    let completedToday = 0;

    for (const s of historySessions) {
      const dayKey = new Date(s.startedAt).toISOString().slice(0, 10);
      const mins = (s.activeSeconds || 0) / 60;
      minutesByDay.set(dayKey, (minutesByDay.get(dayKey) ?? 0) + mins);

      if (dayKey === todayKey) {
        todaySeconds += s.activeSeconds || 0;
        if (s.status === 'completed') completedToday++;
      }

      let catBucket = dayCatMap.get(dayKey);
      if (!catBucket) {
        catBucket = { dsa: 0, review: 0, cs_core: 0, oa: 0, general: 0 };
        dayCatMap.set(dayKey, catBucket);
      }
      const cat = s.category as keyof typeof catBucket;
      if (cat in catBucket) catBucket[cat] += mins;
      else catBucket.general += mins;
    }

    const weeklySeries = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      const key = d.toISOString().slice(0, 10);
      const b = dayCatMap.get(key) ?? { dsa: 0, review: 0, cs_core: 0, oa: 0, general: 0 };
      const dsa = Math.round(b.dsa);
      const review = Math.round(b.review);
      const cs_core = Math.round(b.cs_core);
      const oa = Math.round(b.oa);
      const general = Math.round(b.general);
      weeklySeries.push({
        date: key,
        label: DAY_LABELS[d.getUTCDay()],
        dsa,
        review,
        cs_core,
        oa,
        general,
        total: dsa + review + cs_core + oa + general,
      });
    }

    const dailyGoalMinutes = settingsDoc?.dailyGoalMinutes ?? 120;
    const streak = computeFocusStreak(minutesByDay, dailyGoalMinutes, now);

    return {
      todayMinutes: Math.round(todaySeconds / 60),
      dailyGoalMinutes,
      streak,
      completedToday,
      weeklySeries,
      activeSession: activeSession ?? null,
      recentSessions,
      settings: {
        dailyGoalMinutes,
        defaultPreset: settingsDoc?.defaultPreset ?? 'pomodoro',
        strictTabShield: Boolean(settingsDoc?.strictTabShield),
        ambientSound: settingsDoc?.ambientSound ?? 'off',
        leaderboardOptIn: Boolean(settingsDoc?.leaderboardOptIn),
        leaderboardDisplay: settingsDoc?.leaderboardDisplay ?? 'first_initial',
        focusHandle: settingsDoc?.focusHandle ?? '',
        blockedDomains: settingsDoc?.blockedDomains ?? [
          'youtube.com',
          'instagram.com',
          'x.com',
          'twitter.com',
          'reddit.com',
        ],
        hasExtensionToken: Boolean(settingsDoc?.extensionTokenHash),
      },
    };
  });
}
