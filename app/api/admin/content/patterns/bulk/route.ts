import { NextRequest } from 'next/server';
import { z } from 'zod';
import { withRole } from '@/lib/auth';
import { Pattern } from '@/models';
import { recordActivity } from '@/lib/activity';
import dbConnect from '@/lib/db';

const bulkDeleteSchema = z.object({
  slugs: z.array(z.string().min(1)).min(1).max(100),
});

export async function DELETE(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { slugs } = bulkDeleteSchema.parse(await req.json());

    const result = await Pattern.deleteMany({ slug: { $in: slugs } });

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'admin.pattern.bulk_deleted',
      metadata: { count: result.deletedCount, requested: slugs.length },
    });

    return { success: true, deletedCount: result.deletedCount };
  });
}
