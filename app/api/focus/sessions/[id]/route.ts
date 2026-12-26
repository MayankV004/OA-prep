import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { FocusSession } from '@/models';
import { clampHeartbeatDelta } from '@/lib/focus/scoring';

const updateSessionSchema = z.object({
  action: z.enum([
    'heartbeat',
    'pause',
    'resume',
    'distraction',
    'complete',
    'abandon',
    'paired_action',
  ]),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw { status: 400, message: 'Invalid session ID' };
    }

    const uid = new mongoose.Types.ObjectId(userId);
    const { action } = updateSessionSchema.parse(await req.json());

    const session = await FocusSession.findOne({ _id: id, userId: uid });
    if (!session) throw { status: 404, message: 'Focus session not found' };

    if (session.status === 'completed' || session.status === 'abandoned') {
      return { session };
    }

    const now = new Date();
    const maxAllowedSeconds = session.plannedMinutes * 60 + 60;

    if (action === 'heartbeat') {
      if (session.status === 'active') {
        const delta = clampHeartbeatDelta(new Date(session.lastHeartbeatAt), now);
        session.activeSeconds = Math.min(maxAllowedSeconds, session.activeSeconds + delta);
        session.lastHeartbeatAt = now;
      }
    } else if (action === 'pause') {
      if (session.status === 'active') {
        const delta = clampHeartbeatDelta(new Date(session.lastHeartbeatAt), now);
        session.activeSeconds = Math.min(maxAllowedSeconds, session.activeSeconds + delta);
        session.status = 'paused';
        session.lastHeartbeatAt = now;
      }
    } else if (action === 'resume') {
      session.status = 'active';
      session.lastHeartbeatAt = now;
    } else if (action === 'distraction') {
      session.distractionCount = (session.distractionCount || 0) + 1;
    } else if (action === 'paired_action') {
      session.pairedActionsCount = (session.pairedActionsCount || 0) + 1;
    } else if (action === 'complete') {
      if (session.status === 'active') {
        const delta = clampHeartbeatDelta(new Date(session.lastHeartbeatAt), now);
        session.activeSeconds = Math.min(maxAllowedSeconds, session.activeSeconds + delta);
      }
      session.status = 'completed';
      session.endedAt = now;
      session.lastHeartbeatAt = now;
    } else if (action === 'abandon') {
      if (session.status === 'active') {
        const delta = clampHeartbeatDelta(new Date(session.lastHeartbeatAt), now);
        session.activeSeconds = Math.min(maxAllowedSeconds, session.activeSeconds + delta);
      }
      session.status = 'abandoned';
      session.endedAt = now;
      session.lastHeartbeatAt = now;
    }

    await session.save();
    return { session };
  });
}
