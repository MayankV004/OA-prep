import { NextResponse } from 'next/server';
import { getDynamicPlans } from '@/lib/payments';
import { logger } from '@/lib/telemetry/logger';

// @auth public: static/ISR public pricing catalog
export const revalidate = 300;

export async function GET() {
  try {
    const plans = await getDynamicPlans();
    return NextResponse.json(
      {
        success: true,
        plans,
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=600',
          'CDN-Cache-Control': 'max-age=300',
          'Vercel-CDN-Cache-Control': 'max-age=300',
        },
      }
    );
  } catch (error: unknown) {
    logger.error('Error in /api/pricing', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { success: false, message: 'Failed to retrieve pricing plans' },
      { status: 500 }
    );
  }
}
