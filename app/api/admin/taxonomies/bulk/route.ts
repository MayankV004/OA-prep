import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { withRole } from '@/lib/auth';
import { Taxonomy } from '@/models';
import { recordActivity } from '@/lib/activity';
import dbConnect from '@/lib/db';

const bulkArchiveSchema = z.object({
  ids: z
    .array(z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid taxonomy ID'))
    .min(1)
    .max(200),
});

export async function DELETE(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { ids } = bulkArchiveSchema.parse(await req.json());

    const result = await Taxonomy.updateMany(
      { _id: { $in: ids } },
      { $set: { archived: true } }
    );

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'admin.taxonomy.bulk_archived',
      metadata: { count: result.modifiedCount, requested: ids.length },
    });

    return { success: true, archivedCount: result.modifiedCount };
  });
}
