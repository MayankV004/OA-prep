import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { withAuth } from '@/lib/auth';
import { withCache } from '@/lib/cache';
import dbConnect from '@/lib/db';
import { Group, Pattern, Problem, Question, UserProgress, UserQuestionProgress } from '@/models';

interface PatternProblemMeta {
  title: string;
  difficulty: string;
  url: string;
  patternTitle: string;
  href: string;
}

interface ReviewProblemItem {
  kind: 'problem';
  id: string;
  title: string;
  difficulty: string;
  url: string;
  contextLabel: string;
  href: string;
  timesReviewed: number;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  confidence?: string;
  userNotes?: string;
  isDue: boolean;
}

interface ReviewQuestionItem {
  kind: 'question';
  id: string;
  question: string;
  answer: string;
  keyPoints: string[];
  difficulty: string;
  companyTags: string[];
  contextLabel: string;
  href: string;
  status: string;
  confidence: number;
  timesReviewed: number;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  userNotes?: string;
  isDue: boolean;
}

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const uid = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const [problemRows, questionRows, patternProblemObj] = await Promise.all([
      UserProgress.find({ userId: uid, revision: true })
        .select('problemId timesRevised lastRevisedAt nextReviewAt revisionConfidence userNotes -_id')
        .lean(),
      UserQuestionProgress.find({
        userId: uid,
        $or: [
          { nextReviewAt: { $ne: null } },
          { status: { $in: ['learning', 'reviewing'] } },
          { bookmarked: true },
        ],
      })
        .select('questionId subjectId status confidence timesReviewed lastReviewedAt nextReviewAt userNotes -_id')
        .lean(),
      withCache<Record<string, PatternProblemMeta>>('global:patternProblemMap', 300, async () => {
        const patterns = await Pattern.find()
          .select(
            'title slug variations.variation variations.problems._id variations.problems.name variations.problems.difficulty variations.problems.link'
          )
          .lean();
        const map: Record<string, PatternProblemMeta> = {};
        for (const pat of patterns) {
          for (const v of pat.variations || []) {
            for (const p of v.problems || []) {
              if (!p._id) continue;
              map[String(p._id)] = {
                title: p.name,
                difficulty: p.difficulty,
                url: p.link || '',
                patternTitle: `${pat.title} · ${v.variation}`,
                href: `/dsa/${encodeURIComponent(pat.slug)}`,
              };
            }
          }
        }
        return map;
      }),
    ]);

    const missingProblemIds = problemRows
      .map((r) => String(r.problemId))
      .filter((id) => !(id in patternProblemObj) && mongoose.Types.ObjectId.isValid(id));

    const qIds = questionRows
      .map((r) => String(r.questionId))
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    const gIds = new Set<string>();
    for (const r of questionRows) {
      if (r.subjectId) gIds.add(String(r.subjectId));
    }
    const validGIds = [...gIds].filter((id) => mongoose.Types.ObjectId.isValid(id));

    // Resolve all metadata lookups in a single parallel batch
    const [fallbackProblems, qDocs, gDocs] = await Promise.all([
      missingProblemIds.length
        ? Problem.find({ _id: { $in: missingProblemIds } })
            .select('title difficulty url')
            .lean()
        : Promise.resolve([]),
      qIds.length
        ? Question.find({ _id: { $in: qIds } })
            .select('question answer keyPoints difficulty companyTags subjectId')
            .lean()
        : Promise.resolve([]),
      validGIds.length
        ? Group.find({ _id: { $in: validGIds } }).select('name slug').lean()
        : Promise.resolve([]),
    ]);

    const fallbackMap = new Map(
      fallbackProblems.map((p) => [
        String(p._id),
        { title: p.title as string, difficulty: p.difficulty as string, url: (p.url as string) || '' },
      ])
    );
    const qMap = new Map(qDocs.map((q) => [String(q._id), q]));
    const gMap = new Map(
      gDocs.map((g) => [String(g._id), { name: g.name as string, slug: g.slug as string }])
    );

    const problems: ReviewProblemItem[] = problemRows.map((row) => {
      const id = String(row.problemId);
      const patInfo = patternProblemObj[id];
      const fb = fallbackMap.get(id);
      const nextAt = row.nextReviewAt ? new Date(row.nextReviewAt) : undefined;
      const isDue = !nextAt || nextAt <= endOfToday;

      return {
        kind: 'problem',
        id,
        title: patInfo?.title || fb?.title || 'Marked problem',
        difficulty: patInfo?.difficulty || fb?.difficulty || 'Medium',
        url: patInfo?.url || fb?.url || '',
        contextLabel: patInfo?.patternTitle || 'Revision queue',
        href: patInfo?.href || '/dsa',
        timesReviewed: row.timesRevised ?? 0,
        lastReviewedAt: row.lastRevisedAt ? new Date(row.lastRevisedAt).toISOString() : undefined,
        nextReviewAt: nextAt ? nextAt.toISOString() : undefined,
        confidence: row.revisionConfidence,
        userNotes: (row.userNotes as string) || '',
        isDue,
      };
    });

    const questions: ReviewQuestionItem[] = [];
    for (const row of questionRows) {
      const q = qMap.get(String(row.questionId));
      if (!q) continue;
      const g = gMap.get(String(row.subjectId ?? q.subjectId));
      const nextAt = row.nextReviewAt ? new Date(row.nextReviewAt) : undefined;
      const isDue = !nextAt || nextAt <= endOfToday;

      questions.push({
        kind: 'question',
        id: String(q._id),
        question: q.question as string,
        answer: (q.answer as string) || '',
        keyPoints: (q.keyPoints as string[]) || [],
        difficulty: (q.difficulty as string) || 'Medium',
        companyTags: (q.companyTags as string[]) || [],
        contextLabel: g?.name || 'Interview Q&A',
        href: g?.slug ? `/interview/${encodeURIComponent(g.slug)}` : '/interview',
        status: row.status,
        confidence: row.confidence ?? 0,
        timesReviewed: row.timesReviewed ?? 0,
        lastReviewedAt: row.lastReviewedAt ? new Date(row.lastReviewedAt).toISOString() : undefined,
        nextReviewAt: nextAt ? nextAt.toISOString() : undefined,
        userNotes: (row.userNotes as string) || '',
        isDue,
      });
    }

    const byNextDate = <T extends { nextReviewAt?: string }>(a: T, b: T) => {
      const ta = a.nextReviewAt ? new Date(a.nextReviewAt).getTime() : 0;
      const tb = b.nextReviewAt ? new Date(b.nextReviewAt).getTime() : 0;
      return ta - tb;
    };

    problems.sort(byNextDate);
    questions.sort(byNextDate);

    const reviewedTodayProblems = problemRows.filter(
      (r) => r.lastRevisedAt && new Date(r.lastRevisedAt) >= startOfToday
    ).length;
    const reviewedTodayQuestions = questionRows.filter(
      (r) => r.lastReviewedAt && new Date(r.lastReviewedAt) >= startOfToday
    ).length;

    const dueProblems = problems.filter((p) => p.isDue);
    const dueQuestions = questions.filter((q) => q.isDue);

    return {
      summary: {
        dueNow: dueProblems.length + dueQuestions.length,
        dueProblems: dueProblems.length,
        dueQuestions: dueQuestions.length,
        upcomingTotal: problems.length - dueProblems.length + (questions.length - dueQuestions.length),
        reviewedToday: reviewedTodayProblems + reviewedTodayQuestions,
      },
      due: { problems: dueProblems, questions: dueQuestions },
      upcoming: {
        problems: problems.filter((p) => !p.isDue),
        questions: questions.filter((q) => !q.isDue),
      },
    };
  });
}
