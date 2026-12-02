import { NextRequest } from 'next/server';
import { withAuth, withRole } from '@/lib/auth';
import { Cheatsheet } from '@/models';
import { cheatSheetUpdateSchema } from '@/lib/zod';
import { recordActivity } from '@/lib/activity';
import dbConnect from '@/lib/db';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  return withAuth(req, async () => {
    await dbConnect();
    const { id } = await params;
    const sheet = await Cheatsheet.findById(id);
    if (!sheet) throw { status: 404, message: 'Cheatsheet not found' };
    return Response.json(sheet, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=600',
        'CDN-Cache-Control': 'max-age=300',
        'Vercel-CDN-Cache-Control': 'max-age=300',
      },
    });
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { id } = await params;
    const sheet = await Cheatsheet.findById(id);
    if (!sheet) throw { status: 404, message: 'Cheatsheet not found' };

    const parsed = cheatSheetUpdateSchema.parse(await req.json());
    const changedFields = Object.keys(parsed);
    Object.assign(sheet, parsed);
    await sheet.save();

    recordActivity({
      actorId: userId,
      targetUserId: sheet.userId.toString(),
      kind: 'cheatsheet.updated',
      entity: { type: 'cheatsheet', id: sheet._id.toString(), title: sheet.title },
      metadata: { changedFields },
    });
    return sheet;
  });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { id } = await params;
    const sheet = await Cheatsheet.findById(id);
    if (!sheet) throw { status: 404, message: 'Cheatsheet not found' };

    await sheet.deleteOne();
    recordActivity({
      actorId: userId,
      targetUserId: sheet.userId.toString(),
      kind: 'cheatsheet.deleted',
      entity: { type: 'cheatsheet', id: sheet._id.toString() },
      metadata: { slug: sheet.slug },
    });
    return new Response(null, { status: 204 });
  });
}
