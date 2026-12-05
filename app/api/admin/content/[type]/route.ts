import { NextRequest } from 'next/server';
import { withRole } from '@/lib/auth';
import { Topic, Cheatsheet, Question, Problem, Pattern } from '@/models';
import dbConnect from '@/lib/db';

type Ctx = { params: Promise<{ type: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async () => {
    await dbConnect();

    const { type } = await params;
    const { searchParams } = new URL(req.url);
    const limitParam = searchParams.get('limit');
    const limit = limitParam === 'all' ? 2000 : Math.min(Number(limitParam || 1000), 2000);
    const q = searchParams.get('q');
    const kind = searchParams.get('kind') || 'all';
    const patternFilter = searchParams.get('pattern');

    const query: Record<string, unknown> = {};

    interface ExtractedProblemItem {
      _id: string;
      title: string;
      url?: string;
      difficulty: string;
      kind: string;
      pattern?: string;
      variation?: string;
      company_tags?: string[];
      bucket?: string;
      platform?: string;
      createdAt: Date | string;
    }

    switch (type) {
      case 'problems': {
        const extracted: ExtractedProblemItem[] = [];

        // 1. Fetch Pattern problems if kind is 'all' or 'pattern'
        if (kind === 'all' || kind === 'pattern') {
          const patternQuery: Record<string, unknown> = {};
          if (patternFilter && patternFilter !== 'all') {
            patternQuery.$or = [
              { slug: patternFilter },
              { title: { $regex: patternFilter, $options: 'i' } }
            ];
          }
          interface LeanPatternProblem {
            _id?: { toString(): string };
            name: string;
            link?: string;
            difficulty?: string;
            company_tags?: string[];
          }
          interface LeanPatternDoc {
            title: string;
            slug: string;
            createdAt?: Date | string;
            variations?: Array<{
              variation?: string;
              title?: string;
              problems?: LeanPatternProblem[];
            }>;
          }
          const patterns = await Pattern.find(patternQuery).lean<LeanPatternDoc[]>();

          patterns.forEach((p) => {
            p.variations?.forEach((v) => {
              v.problems?.forEach((prob) => {
                if (!q || prob.name?.toLowerCase().includes(q.toLowerCase())) {
                  extracted.push({
                    _id: prob._id?.toString() || `${p.slug}-${prob.name}`,
                    title: prob.name,
                    url: prob.link,
                    difficulty: prob.difficulty || 'Medium',
                    kind: 'pattern',
                    pattern: p.title,
                    variation: v.variation || v.title,
                    company_tags: prob.company_tags || [],
                    createdAt: p.createdAt || new Date().toISOString()
                  });
                }
              });
            });
          });
        }

        // 2. Fetch Non-Standard and CP problems if kind is 'all', 'nonstandard', or 'cp'
        if (kind === 'all' || kind === 'nonstandard' || kind === 'cp') {
          const problemQuery: Record<string, unknown> = {};
          if (kind !== 'all') {
            problemQuery.kind = kind;
          }
          if (q) {
            problemQuery.title = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
          }

          interface LeanProblemDoc {
            _id?: { toString(): string };
            title: string;
            url?: string;
            difficulty: string;
            kind?: string;
            bucket?: string;
            platform?: string;
            createdAt?: Date | string;
          }
          const dbProblems = await Problem.find(problemQuery).sort({ createdAt: -1 }).lean<LeanProblemDoc[]>();
          dbProblems.forEach((prob) => {
            extracted.push({
              _id: prob._id?.toString() || '',
              title: prob.title,
              url: prob.url,
              difficulty: prob.difficulty,
              kind: prob.kind || 'nonstandard',
              bucket: prob.bucket,
              platform: prob.platform,
              createdAt: prob.createdAt || new Date().toISOString()
            });
          });
        }

        return { data: extracted.slice(0, limit) };
      }
      case 'topics': {
        if (q) {
          const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          query.title = { $regex: safeQ, $options: 'i' };
        }
        const data = await Topic.find(query).sort({ createdAt: -1 }).limit(limit).populate('userId', 'name email');
        return { data };
      }
      case 'cheatsheets': {
        if (q) {
          const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          query.title = { $regex: safeQ, $options: 'i' };
        }
        const data = await Cheatsheet.find(query).sort({ createdAt: -1 }).limit(limit).populate('userId', 'name email');
        return { data };
      }
      case 'questions': {
        if (q) {
          const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          query.question = { $regex: safeQ, $options: 'i' };
        }
        const data = await Question.find(query).sort({ createdAt: -1 }).limit(limit).populate('userId', 'name email');
        return { data };
      }
      default:
        throw { status: 400, message: 'Invalid content type' };
    }
  });
}
