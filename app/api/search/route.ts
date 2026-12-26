import { NextRequest } from 'next/server';
import { withAuth } from '@/lib/auth';
import { Topic, Cheatsheet, Question, Group } from '@/models';
import { searchQuerySchema } from '@/lib/zod';
import dbConnect from '@/lib/db';
import mongoose from 'mongoose';

type SearchResultItem = Record<string, unknown> & {
  _id: unknown;
  _type: 'topic' | 'cheatsheet' | 'question';
  score?: number;
  href?: string;
};

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId, role }) => {
    await dbConnect();
    const parsed = searchQuerySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
    const { q, kind, scope, limit } = parsed;

    if (scope === 'all' && role !== 'admin') throw { status: 403, message: 'Forbidden' };

    const userFilter = scope === 'all' ? {} : { userId: new mongoose.Types.ObjectId(userId) };
    const textFilter = { $text: { $search: q } };
    const scoreSort = { score: { $meta: 'textScore' } };

    const searches: Promise<SearchResultItem[]>[] = [];

    if (kind === 'all' || kind === 'topics') {
      searches.push(
        Topic.find({ ...userFilter, ...textFilter }, { score: scoreSort })
          .sort(scoreSort)
          .limit(limit)
          .lean()
          .then((r) => r.map((d) => ({ ...d, _type: 'topic' as const })))
      );
    }
    if (kind === 'all' || kind === 'cheatsheets') {
      searches.push(
        Cheatsheet.find({ ...userFilter, ...textFilter }, { score: scoreSort })
          .sort(scoreSort)
          .limit(limit)
          .lean()
          .then((r) => r.map((d) => ({ ...d, _type: 'cheatsheet' as const })))
      );
    }
    if (kind === 'all' || kind === 'questions') {
      searches.push(
        Question.find({ ...userFilter, ...textFilter }, { score: scoreSort })
          .sort(scoreSort)
          .limit(limit)
          .lean()
          .then((r) => r.map((d) => ({ ...d, _type: 'question' as const })))
      );
    }

    const results = (await Promise.all(searches)).flat();
    results.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const top = results.slice(0, limit);

    // Resolve group slugs/kinds in one query so hits can deep-link cleanly
    const groupIds = new Set<string>();
    for (const item of top) {
      if (item._type === 'topic' && item.groupId) groupIds.add(String(item.groupId));
      if (item._type === 'question' && item.subjectId) groupIds.add(String(item.subjectId));
    }

    const validGroupIds = [...groupIds].filter((id) => mongoose.Types.ObjectId.isValid(id));
    const groups = validGroupIds.length
      ? await Group.find({ _id: { $in: validGroupIds } })
          .select('slug kind')
          .lean()
      : [];
    const groupMap = new Map(
      groups.map((g) => [String(g._id), { slug: g.slug as string, kind: g.kind as string }])
    );

    return top.map((item) => {
      if (item._type === 'cheatsheet' && typeof item.slug === 'string' && item.slug) {
        return { ...item, href: `/cheatsheets/${encodeURIComponent(item.slug)}` };
      }
      if (item._type === 'topic') {
        const g = item.groupId ? groupMap.get(String(item.groupId)) : undefined;
        if (g?.slug) {
          const base = g.kind === 'advanced' ? '/advanced' : '/subjects';
          return { ...item, href: `${base}/${encodeURIComponent(g.slug)}/${encodeURIComponent(String(item._id))}` };
        }
        return { ...item, href: '/subjects' };
      }
      if (item._type === 'question') {
        const g = item.subjectId ? groupMap.get(String(item.subjectId)) : undefined;
        return { ...item, href: g?.slug ? `/interview/${encodeURIComponent(g.slug)}` : '/interview' };
      }
      return item;
    });
  });
}
