import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { FocusSession } from '@/models';

const createSessionSchema = z.object({
  preset: z.enum(['pomodoro', 'deep_work', 'oa_sprint', 'custom']).default('pomodoro'),
  mode: z.enum(['focus', 'break']).default('focus'),
  category: z.enum(['dsa', 'review', 'cs_core', 'oa', 'general']).default('dsa'),
  targetLabel: z.string().trim().min(1).max(120).default('Focus Session'),
  targetType: z.string().trim().max(40).optional().default(''),
  targetId: z.string().trim().max(80).optional().default(''),
  plannedMinutes: z.number().int().min(1).max(240),
  blockStrictMode: z.boolean().optional().default(false),
});

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const uid = new mongoose.Types.ObjectId(userId);
    const { searchParams } = new URL(req.url);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 20));
    const sessions = await FocusSession.find({ userId: uid })
      .sort({ startedAt: -1 })
      .limit(limit)
      .lean();
    return { sessions };
  });
}

export async function POST(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const uid = new mongoose.Types.ObjectId(userId);
    const parsed = createSessionSchema.parse(await req.json());
    const now = new Date();

    // Enforce single active session invariant per user
    await FocusSession.updateMany(
      { userId: uid, status: { $in: ['active', 'paused'] } },
      { $set: { status: 'abandoned', endedAt: now } }
    );

    const session = await FocusSession.create({
      userId: uid,
      preset: parsed.preset,
      mode: parsed.mode,
      category: parsed.category,
      targetRef: {
        type: parsed.targetType || '',
        id: parsed.targetId || '',
        label: parsed.targetLabel,
      },
      plannedMinutes: parsed.plannedMinutes,
      activeSeconds: 0,
      distractionCount: 0,
      pairedActionsCount: 0,
      status: 'active',
      blockStrictMode: parsed.blockStrictMode,
      startedAt: now,
      lastHeartbeatAt: now,
    });

    return Response.json({ session }, { status: 201 });
  });
}
