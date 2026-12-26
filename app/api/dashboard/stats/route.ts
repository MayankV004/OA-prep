import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { withAuth } from '@/lib/auth';
import { Activity, Pattern, UserProgress } from '@/models';
import { withCache } from '@/lib/cache';
import dbConnect from '@/lib/db';

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId, role }) => {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const targetUserId =
      searchParams.get('userId') === 'me' || !searchParams.get('userId')
        ? userId
        : searchParams.get('userId')!;
    if (targetUserId !== userId && role !== 'admin') throw { status: 403, message: 'Forbidden' };

    const uid = new mongoose.Types.ObjectId(targetUserId);
    const oneYearAgoMs = Date.now() - 365 * 24 * 60 * 60 * 1000;

    // Fetch problem difficulty map (cached L1/L2 for 5 min), user progress (projection only), and recent activity in parallel
    const [problemDifficultyMap, userProgress, recent] = await Promise.all([
      withCache<Record<string, string>>('global:problemDifficultyMap', 300, async () => {
        const patterns = await Pattern.find()
          .select('variations.problems._id variations.problems.difficulty')
          .lean();
        const map: Record<string, string> = {};
        for (const pat of patterns) {
          for (const v of pat.variations || []) {
            for (const p of v.problems || []) {
              if (p._id) map[String(p._id)] = p.difficulty;
            }
          }
        }
        return map;
      }),
      UserProgress.find({ userId: uid, completed: true })
        .select('problemId completedAt -_id')
        .lean<Array<{ problemId: string; completedAt?: Date }>>(),
      Activity.find({ targetUserId: uid }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const totalPatternProblems = Object.keys(problemDifficultyMap).length;
    let completedPatternProblems = 0;
    const difficultyMix: Record<string, number> = { Easy: 0, Medium: 0, Hard: 0 };
    const dailyCounts = new Map<string, number>();

    for (const up of userProgress) {
      const difficulty = problemDifficultyMap[up.problemId];
      if (difficulty !== undefined) {
        completedPatternProblems++;
        difficultyMix[difficulty] = (difficultyMix[difficulty] || 0) + 1;
      }
      if (up.completedAt) {
        const dt = new Date(up.completedAt);
        if (dt.getTime() >= oneYearAgoMs) {
          const key = dt.toISOString().slice(0, 10);
          dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
        }
      }
    }

    const trend = [...dailyCounts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, completed]) => ({ date, completed }));

    return {
      totalsByKind: [
        { kind: 'pattern', total: totalPatternProblems, completed: completedPatternProblems },
      ],
      difficultyMix,
      trend,
      recent,
    };
  });
}
