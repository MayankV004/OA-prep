import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { withAuth } from '@/lib/auth';
import { withCache } from '@/lib/cache';
import dbConnect from '@/lib/db';
import { FocusSession, FocusSettings, User, type IFocusSettings } from '@/models';
import {
  computeWeightedFocusScore,
  formatLeaderboardName,
  getWeekBounds,
} from '@/lib/focus/scoring';

interface ComputedRow {
  userId: string;
  displayName: string;
  college: string;
  focusMinutes: number;
  scoredMinutes: number;
  outputBonus: number;
  distractionPenalty: number;
  totalScore: number;
  sessionsCompleted: number;
}

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope') === 'college' ? 'college' : 'global';
    const week = searchParams.get('week') === 'previous' ? 'previous' : 'current';
    const { start, end, weekKey } = getWeekBounds(week);

    const uid = new mongoose.Types.ObjectId(userId);
    const [myUser, mySettings] = await Promise.all([
      User.findById(uid).select('college -_id').lean<{ college?: string } | null>(),
      FocusSettings.findOne({ userId: uid })
        .select('leaderboardOptIn -_id')
        .lean<IFocusSettings | null>(),
    ]);

    const userCollege = (myUser?.college || '').trim();
    const collegeKey = scope === 'college' ? userCollege.toLowerCase() : 'all';

    if (scope === 'college' && !userCollege) {
      return {
        scope,
        week,
        weekKey,
        userCollege: '',
        optedIn: Boolean(mySettings?.leaderboardOptIn),
        entries: [],
        myEntry: null,
      };
    }

    const cacheKey = `focus:leaderboard:${scope}:${collegeKey}:${weekKey}`;
    const ranked = await withCache<ComputedRow[]>(cacheKey, 120, async () => {
      const optedInSettings = await FocusSettings.find({ leaderboardOptIn: true })
        .select('userId leaderboardDisplay focusHandle -_id')
        .lean<Array<{ userId: mongoose.Types.ObjectId; leaderboardDisplay: 'first_initial' | 'handle' | 'anonymous'; focusHandle?: string }>>();

      if (optedInSettings.length === 0) return [];

      const optedIds = optedInSettings.map((s) => s.userId);
      const settingsMap = new Map(optedInSettings.map((s) => [String(s.userId), s]));

      const usersQuery: Record<string, unknown> = {
        _id: { $in: optedIds },
        disabled: { $ne: true },
      };
      const users = await User.find(usersQuery)
        .select('name college')
        .lean<Array<{ _id: mongoose.Types.ObjectId; name: string; college?: string }>>();

      const filteredUsers =
        scope === 'college'
          ? users.filter((u) => (u.college || '').trim().toLowerCase() === collegeKey)
          : users;

      if (filteredUsers.length === 0) return [];

      const targetIds = filteredUsers.map((u) => u._id);
      const userMap = new Map(filteredUsers.map((u) => [String(u._id), u]));

      const sessions = await FocusSession.find({
        userId: { $in: targetIds },
        mode: 'focus',
        startedAt: { $gte: start, $lte: end },
        $or: [{ status: 'completed' }, { activeSeconds: { $gte: 600 } }],
      })
        .select('userId startedAt activeSeconds pairedActionsCount distractionCount status -_id')
        .lean();

      const byUser = new Map<string, typeof sessions>();
      for (const s of sessions) {
        const key = String(s.userId);
        const list = byUser.get(key) ?? [];
        list.push(s);
        byUser.set(key, list);
      }

      const rows: ComputedRow[] = [];
      for (const [id, list] of byUser.entries()) {
        const score = computeWeightedFocusScore(list);
        if (score.rawMinutes <= 0) continue;
        const u = userMap.get(id);
        const st = settingsMap.get(id);
        rows.push({
          userId: id,
          displayName: formatLeaderboardName(
            u?.name,
            st?.leaderboardDisplay ?? 'first_initial',
            st?.focusHandle
          ),
          college: (u?.college || '').trim(),
          focusMinutes: score.rawMinutes,
          scoredMinutes: score.scoredMinutes,
          outputBonus: score.outputBonus,
          distractionPenalty: score.distractionPenalty,
          totalScore: score.totalScore,
          sessionsCompleted: list.filter((s) => s.status === 'completed').length,
        });
      }

      rows.sort((a, b) => b.totalScore - a.totalScore || b.sessionsCompleted - a.sessionsCompleted);
      return rows;
    });

    const formatted = ranked.map((r, idx) => ({
      rank: idx + 1,
      displayName: r.displayName,
      college: r.college,
      focusMinutes: r.focusMinutes,
      scoredMinutes: r.scoredMinutes,
      outputBonus: r.outputBonus,
      distractionPenalty: r.distractionPenalty,
      totalScore: r.totalScore,
      sessionsCompleted: r.sessionsCompleted,
      isYou: r.userId === userId,
    }));

    const myEntry = formatted.find((r) => r.isYou) ?? null;

    return {
      scope,
      week,
      weekKey,
      userCollege,
      optedIn: Boolean(mySettings?.leaderboardOptIn),
      entries: formatted.slice(0, 50),
      myEntry,
    };
  });
}
