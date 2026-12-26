import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import {
  AssessmentSubmission,
  FocusMilestone,
  FocusSession,
  FocusSettings,
  UserProgress,
  UserQuestionProgress,
  type IFocusMilestone,
  type IFocusSettings,
} from '@/models';
import { computeFocusStreak } from '@/lib/focus/scoring';

const createMilestoneSchema = z.object({
  title: z.string().trim().min(2).max(120),
  kind: z.enum(['focus_hours', 'problems_solved', 'review_cards', 'oa_completed', 'streak_days']),
  targetValue: z.number().min(1).max(10000),
  autoVerified: z.boolean().optional().default(true),
  filterCategory: z.string().trim().max(30).optional().default(''),
  deadline: z.string().nullable().optional(),
});

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const uid = new mongoose.Types.ObjectId(userId);

    const milestones = await FocusMilestone.find({ userId: uid })
      .sort({ completedAt: 1, deadline: 1, createdAt: -1 })
      .lean<IFocusMilestone[]>();

    const hasAuto = milestones.some((m) => m.autoVerified);
    if (!hasAuto) {
      return { milestones };
    }

    const [focusSessions, problemsSolved, reviewCards, oaCompleted, settingsDoc] = await Promise.all([
      FocusSession.find({ userId: uid, mode: 'focus', activeSeconds: { $gt: 0 } })
        .select('category activeSeconds startedAt -_id')
        .lean(),
      UserProgress.countDocuments({ userId: uid, completed: true }),
      UserQuestionProgress.countDocuments({ userId: uid, timesReviewed: { $gt: 0 } }),
      AssessmentSubmission.countDocuments({ userId: uid, status: 'completed' }),
      FocusSettings.findOne({ userId: uid }).select('dailyGoalMinutes -_id').lean<IFocusSettings | null>(),
    ]);

    const minutesByDay = new Map<string, number>();
    let totalFocusMinutes = 0;
    const catMinutes: Record<string, number> = {};
    for (const s of focusSessions) {
      const mins = (s.activeSeconds || 0) / 60;
      totalFocusMinutes += mins;
      catMinutes[s.category] = (catMinutes[s.category] ?? 0) + mins;
      const dayKey = new Date(s.startedAt).toISOString().slice(0, 10);
      minutesByDay.set(dayKey, (minutesByDay.get(dayKey) ?? 0) + mins);
    }

    const currentStreak = computeFocusStreak(minutesByDay, settingsDoc?.dailyGoalMinutes ?? 120);

    const enriched = await Promise.all(
      milestones.map(async (m) => {
        if (!m.autoVerified) return m;
        let current = m.currentValue ?? 0;
        if (m.kind === 'focus_hours') {
          const mins = m.filterCategory ? catMinutes[m.filterCategory] ?? 0 : totalFocusMinutes;
          current = Math.round((mins / 60) * 10) / 10;
        } else if (m.kind === 'problems_solved') {
          current = problemsSolved;
        } else if (m.kind === 'review_cards') {
          current = reviewCards;
        } else if (m.kind === 'oa_completed') {
          current = oaCompleted;
        } else if (m.kind === 'streak_days') {
          current = currentStreak;
        }

        const isNowDone = current >= m.targetValue;
        const completedAt = m.completedAt ?? (isNowDone ? new Date() : undefined);

        if (current !== m.currentValue || (isNowDone && !m.completedAt)) {
          await FocusMilestone.updateOne(
            { _id: m._id },
            { $set: { currentValue: current, ...(completedAt ? { completedAt } : {}) } }
          );
        }

        return { ...m, currentValue: current, completedAt };
      })
    );

    return { milestones: enriched };
  });
}

export async function POST(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const uid = new mongoose.Types.ObjectId(userId);
    const parsed = createMilestoneSchema.parse(await req.json());

    const deadline = parsed.deadline ? new Date(parsed.deadline) : undefined;
    if (deadline && Number.isNaN(deadline.getTime())) {
      throw { status: 400, message: 'Invalid deadline date' };
    }

    const milestone = await FocusMilestone.create({
      userId: uid,
      title: parsed.title,
      kind: parsed.kind,
      targetValue: parsed.targetValue,
      currentValue: 0,
      autoVerified: parsed.autoVerified,
      filterCategory: parsed.filterCategory || '',
      ...(deadline ? { deadline } : {}),
    });

    return Response.json({ milestone }, { status: 201 });
  });
}
