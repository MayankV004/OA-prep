import { NextRequest, NextResponse } from 'next/server';
import { syncContests } from '@/lib/contests/aggregator';
import { env } from '@/lib/config';
import { withPublic } from '@/lib/auth';
import { logger } from '@/lib/telemetry/logger';

export async function GET(req: NextRequest) {
  return withPublic(req, 'cron:bearer-secret', () => handleSync(req));
}

export async function POST(req: NextRequest) {
  return withPublic(req, 'cron:bearer-secret', () => handleSync(req));
}

async function handleSync(req: NextRequest) {
  // Authorization check for cron endpoint: fail-closed in production
  const authHeader = req.headers.get('authorization');
  const cronSecret = env.CRON_SECRET;
  const isDev = process.env.NODE_ENV !== 'production';

  if (!isDev) {
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  } else if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const startTime = Date.now();
    const result = await syncContests();
    const durationMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      message: 'Contests synced successfully',
      durationMs,
      result,
    });
  } catch (error: unknown) {
    logger.error('Cron contests-sync failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Contest sync failed' },
      { status: 500 }
    );
  }
}
