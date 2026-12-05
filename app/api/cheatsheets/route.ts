import { NextRequest } from 'next/server';
import { withAuth, withRole } from '@/lib/auth';
import { Cheatsheet } from '@/models';
import { cheatSheetWriteSchema } from '@/lib/zod';
import { recordActivity } from '@/lib/activity';
import dbConnect from '@/lib/db';

export async function GET(req: NextRequest) {
  return withAuth(req, async () => {
    await dbConnect();
    const { searchParams } = new URL(req.url);

    const query: Record<string, string> = {};
    const tag = searchParams.get('tag');
    const subjectId = searchParams.get('subjectId');
    if (tag) query.tags = tag;
    if (subjectId) query.subjectId = subjectId;

    const cheatsheets = await Cheatsheet.find(query).sort({ updatedAt: -1 });
    return Response.json(cheatsheets, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=600',
        'CDN-Cache-Control': 'max-age=300',
        'Vercel-CDN-Cache-Control': 'max-age=300',
      },
    });
  });
}

export async function POST(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();

    const body = await req.json();
    const parsed = cheatSheetWriteSchema.parse(body);

    const slug = parsed.slug || `${parsed.title!.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

    const created = await Cheatsheet.create({ ...parsed, slug, userId });
    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'cheatsheet.created',
      entity: { type: 'cheatsheet', id: created._id.toString(), title: created.title },
      metadata: { slug: created.slug },
    });
    return Response.json(created, { status: 201 });
  });
}
