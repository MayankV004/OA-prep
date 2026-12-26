import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { FocusMilestone } from '@/models';

const patchMilestoneSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  targetValue: z.number().min(1).max(10000).optional(),
  currentValue: z.number().min(0).max(100000).optional(),
  deadline: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw { status: 400, message: 'Invalid milestone ID' };
    }
    const uid = new mongoose.Types.ObjectId(userId);
    const parsed = patchMilestoneSchema.parse(await req.json());

    const existing = await FocusMilestone.findOne({ _id: id, userId: uid });
    if (!existing) throw { status: 404, message: 'Milestone not found' };

    if (parsed.title !== undefined) existing.title = parsed.title;
    if (parsed.targetValue !== undefined) existing.targetValue = parsed.targetValue;
    if (parsed.currentValue !== undefined) existing.currentValue = parsed.currentValue;
    if (parsed.deadline !== undefined) {
      existing.deadline = parsed.deadline ? new Date(parsed.deadline) : undefined;
    }

    if (existing.currentValue >= existing.targetValue && !existing.completedAt) {
      existing.completedAt = new Date();
    } else if (existing.currentValue < existing.targetValue && existing.completedAt) {
      existing.completedAt = undefined;
    }

    await existing.save();
    return { milestone: existing };
  });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw { status: 400, message: 'Invalid milestone ID' };
    }
    const uid = new mongoose.Types.ObjectId(userId);
    const deleted = await FocusMilestone.findOneAndDelete({ _id: id, userId: uid });
    if (!deleted) throw { status: 404, message: 'Milestone not found' };
    return { success: true };
  });
}
