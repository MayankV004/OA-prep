import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { withRole } from '@/lib/auth';
import { AssessmentSubmission } from '@/models/assessmentSubmission';
import { User } from '@/models/user';
import { Assessment } from '@/models/assessment';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return withRole(req, 'admin', async () => {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const verdict = searchParams.get('verdict') || 'all';
    const minRisk = Number(searchParams.get('minRisk') || 0);
    const search = searchParams.get('search')?.trim() || '';
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 50)));
    const skip = Math.max(0, Number(searchParams.get('skip') || 0));

    const filter: Record<string, unknown> = {};

    interface PopulatedProctorSubmission {
      userId?: { name?: string; email?: string; image?: string };
      assessmentId?: { title?: string; company?: string; difficulty?: string; slug?: string; durationMinutes?: number };
      [key: string]: unknown;
    }

    if (verdict && verdict !== 'all') {
      filter.integrityVerdict = verdict;
    }

    if (minRisk > 0) {
      filter.cheatingRiskPercentage = { $gte: minRisk };
    }

    // Server-side search before pagination so older flagged sessions remain discoverable
    if (search) {
      const safeQ = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const [matchedUsers, matchedAssessments] = await Promise.all([
        User.find({
          $or: [
            { name: { $regex: safeQ, $options: 'i' } },
            { email: { $regex: safeQ, $options: 'i' } },
          ],
        })
          .select('_id')
          .lean<Array<{ _id: unknown }>>(),
        Assessment.find({
          $or: [
            { title: { $regex: safeQ, $options: 'i' } },
            { company: { $regex: safeQ, $options: 'i' } },
            { slug: { $regex: safeQ, $options: 'i' } },
          ],
        })
          .select('_id')
          .lean<Array<{ _id: unknown }>>(),
      ]);

      filter.$or = [
        { userId: { $in: matchedUsers.map((u) => u._id) } },
        { assessmentId: { $in: matchedAssessments.map((a) => a._id) } },
      ];
    }

    const [submissions, total, flaggedCount, suspiciousCount, cleanCount] = await Promise.all([
      AssessmentSubmission.find(filter)
        .populate('userId', 'name email image')
        .populate('assessmentId', 'title company difficulty slug durationMinutes')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean<PopulatedProctorSubmission[]>(),
      AssessmentSubmission.countDocuments(filter),
      AssessmentSubmission.countDocuments({ integrityVerdict: 'flagged' }),
      AssessmentSubmission.countDocuments({ integrityVerdict: 'suspicious' }),
      AssessmentSubmission.countDocuments({ integrityVerdict: 'clean' }),
    ]);

    return NextResponse.json({
      data: submissions,
      stats: {
        total,
        flaggedCount,
        suspiciousCount,
        cleanCount,
      },
    });
  });
}
