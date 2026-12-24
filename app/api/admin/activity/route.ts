import { NextRequest } from 'next/server';
import { withRole } from '@/lib/auth';
import { Activity } from '@/models';
import dbConnect from '@/lib/db';
import mongoose from 'mongoose';

export async function GET(req: NextRequest) {
  return withRole(req, 'admin', async () => {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit') ?? 100), 500);
    const cursor = searchParams.get('cursor');

    const query: {
      actorId?: mongoose.Types.ObjectId;
      targetUserId?: mongoose.Types.ObjectId;
      kind?: string;
      createdAt?: { $gte?: Date; $lte?: Date };
      _id?: { $lt: mongoose.Types.ObjectId };
      $or?: Array<Record<string, unknown>>;
    } = {};
    const actorIdParam = searchParams.get('actorId');
    const targetUserIdParam = searchParams.get('targetUserId');
    const q = searchParams.get('q')?.trim();

    if (actorIdParam && mongoose.Types.ObjectId.isValid(actorIdParam)) {
      query.actorId = new mongoose.Types.ObjectId(actorIdParam);
    }
    if (targetUserIdParam && mongoose.Types.ObjectId.isValid(targetUserIdParam)) {
      query.targetUserId = new mongoose.Types.ObjectId(targetUserIdParam);
    }
    const kindParam = searchParams.get('kind');
    if (kindParam) query.kind = kindParam;
    if (q) {
      const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { kind: { $regex: safeQ, $options: 'i' } },
        { 'entity.title': { $regex: safeQ, $options: 'i' } },
        { ip: { $regex: safeQ, $options: 'i' } },
      ];
    }
    if (searchParams.get('from')) query.createdAt = { $gte: new Date(searchParams.get('from')!) };
    if (searchParams.get('to')) query.createdAt = { ...query.createdAt, $lte: new Date(searchParams.get('to')!) };
    if (cursor && mongoose.Types.ObjectId.isValid(cursor)) {
      query._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    }

    const activities = await Activity.find(query).sort({ createdAt: -1 }).limit(limit + 1);
    const hasMore = activities.length > limit;
    const results = hasMore ? activities.slice(0, limit) : activities;
    return { data: results, nextCursor: hasMore ? results[results.length - 1]._id : null };
  });
}
