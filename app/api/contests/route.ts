import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Contest } from '@/models/contest';
import { syncContests, getMockUpcomingContests } from '@/lib/contests/aggregator';
import { withPublic } from '@/lib/auth';
import { logger } from '@/lib/telemetry/logger';

export async function GET(req: NextRequest) {
  return withPublic(req, 'public:contests-catalog', async () => {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get('platform');
    const status = searchParams.get('status') || 'UPCOMING,RUNNING';
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100);

    const VALID_STATUSES = new Set(['UPCOMING', 'RUNNING', 'COMPLETED']);
    const statusArray = status
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s) => VALID_STATUSES.has(s));

    const finalStatuses = statusArray.length > 0 ? statusArray : ['UPCOMING', 'RUNNING'];

    const filter: Record<string, unknown> = {
      status: { $in: finalStatuses },
    };

    const VALID_PLATFORMS = new Set(['leetcode', 'codeforces', 'codechef', 'atcoder', 'hackerearth']);
    if (platform && platform !== 'all' && VALID_PLATFORMS.has(platform.toLowerCase())) {
      filter.platform = platform.toLowerCase();
    }

    let contests = await Contest.find(filter)
      .sort({ startTime: 1 })
      .limit(limit)
      .lean();

    // If database is completely empty, seed initial contests
    const totalContestsInDb = await Contest.estimatedDocumentCount();
    if (totalContestsInDb === 0) {
      await syncContests().catch((err) =>
        logger.error('Failed initial contest sync', {
          error: err instanceof Error ? err.message : String(err),
        })
      );
      contests = await Contest.find(filter)
        .sort({ startTime: 1 })
        .limit(limit)
        .lean();

      if (contests.length === 0) {
        // Fallback to in-memory mock if DB sync couldn't reach APIs
        contests = getMockUpcomingContests() as unknown as typeof contests;
      }
    }

    return NextResponse.json(
      {
        success: true,
        count: contests.length,
        contests,
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=600',
          'CDN-Cache-Control': 'max-age=300',
          'Vercel-CDN-Cache-Control': 'max-age=300',
        },
      }
    );
  });
}
