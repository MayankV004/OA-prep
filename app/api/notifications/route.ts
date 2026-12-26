import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import {
  Contest,
  Feedback,
  FocusMilestone,
  UserProgress,
  UserQuestionProgress,
} from '@/models';

export interface NotificationItem {
  id: string;
  kind: 'review' | 'contest' | 'feedback' | 'milestone';
  title: string;
  detail: string;
  href: string;
  timestamp: string;
}

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const uid = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const [
      dueProblemsCount,
      dueQuestionsCount,
      upcomingContests,
      feedbackUpdates,
      dueMilestones,
    ] = await Promise.all([
      UserProgress.countDocuments({
        userId: uid,
        revision: true,
        $or: [
          { nextReviewAt: { $lte: endOfToday } },
          { nextReviewAt: { $exists: false } },
          { nextReviewAt: null },
        ],
      }),
      UserQuestionProgress.countDocuments({
        userId: uid,
        status: { $in: ['learning', 'reviewing'] },
        $or: [
          { nextReviewAt: { $lte: endOfToday } },
          { nextReviewAt: { $exists: false } },
          { nextReviewAt: null },
        ],
      }),
      Contest.find({
        startTime: { $gte: now, $lte: in48h },
        status: 'UPCOMING',
      })
        .sort({ startTime: 1 })
        .limit(3)
        .select('name platform startTime')
        .lean(),
      Feedback.find({
        userId: uid,
        status: { $ne: 'pending' },
      })
        .sort({ updatedAt: -1 })
        .limit(3)
        .select('title status adminNotes updatedAt')
        .lean(),
      FocusMilestone.find({
        userId: uid,
        completedAt: { $exists: false },
        deadline: { $gte: now, $lte: in48h },
      })
        .sort({ deadline: 1 })
        .limit(2)
        .select('title currentValue targetValue deadline')
        .lean(),
    ]);

    const items: NotificationItem[] = [];

    if (dueProblemsCount > 0 || dueQuestionsCount > 0) {
      const parts: string[] = [];
      if (dueProblemsCount > 0) {
        parts.push(`${dueProblemsCount} problem${dueProblemsCount === 1 ? '' : 's'}`);
      }
      if (dueQuestionsCount > 0) {
        parts.push(`${dueQuestionsCount} flashcard${dueQuestionsCount === 1 ? '' : 's'}`);
      }
      items.push({
        id: 'review-due',
        kind: 'review',
        title: 'Daily review queue ready',
        detail: `${parts.join(' and ')} scheduled for review today.`,
        href: '/review',
        timestamp: now.toISOString(),
      });
    }

    for (const m of dueMilestones) {
      const hoursLeft = Math.max(
        1,
        Math.round((new Date(m.deadline as Date).getTime() - now.getTime()) / 3600000)
      );
      items.push({
        id: `milestone-${String(m._id)}`,
        kind: 'milestone',
        title: `Milestone due in ~${hoursLeft}h`,
        detail: `${m.title} (${m.currentValue} / ${m.targetValue})`,
        href: '/focus',
        timestamp: new Date(m.deadline as Date).toISOString(),
      });
    }

    for (const c of upcomingContests) {
      const hoursAway = Math.max(
        1,
        Math.round((new Date(c.startTime).getTime() - now.getTime()) / 3600000)
      );
      items.push({
        id: `contest-${String(c._id)}`,
        kind: 'contest',
        title: `${c.name}`,
        detail: `${String(c.platform).toUpperCase()} · starts in ~${hoursAway}h`,
        href: '/cp/contests',
        timestamp: new Date(c.startTime).toISOString(),
      });
    }

    for (const f of feedbackUpdates) {
      const statusLabel = String(f.status).replace('_', ' ');
      items.push({
        id: `feedback-${String(f._id)}`,
        kind: 'feedback',
        title: `Report marked ${statusLabel}`,
        detail: f.adminNotes ? `${f.title} — ${f.adminNotes}` : f.title,
        href: '/feedback',
        timestamp: new Date(f.updatedAt || now).toISOString(),
      });
    }

    return {
      count: items.length,
      items,
    };
  });
}
