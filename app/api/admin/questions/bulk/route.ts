import { NextRequest } from 'next/server';
import { z } from 'zod';
import { withRole } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { Question } from '@/models';
import { recordActivity } from '@/lib/activity';

const bulkItemSchema = z.object({
  question: z.string().min(1),
  answer: z.string().optional().default(''),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional().default('Medium'),
  keyPoints: z.array(z.string()).optional().default([]),
  companyTags: z.array(z.string()).optional().default([]),
  tags: z.array(z.string()).optional().default([]),
});

const bulkCreateSchema = z.object({
  subjectId: z.string().min(1),
  items: z.array(bulkItemSchema).min(1).max(200),
});

const bulkPatchSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(200),
  subjectId: z.string().min(1).optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
});

const bulkDeleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(200),
});

/** Bulk import flashcards into a specific topic. */
export async function POST(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { subjectId, items } = bulkCreateSchema.parse(await req.json());

    const docs = items.map((item) => ({
      userId,
      subjectId,
      question: item.question.trim(),
      answer: item.answer ?? '',
      difficulty: item.difficulty ?? 'Medium',
      keyPoints: item.keyPoints ?? [],
      companyTags: item.companyTags ?? [],
      tags: item.tags ?? [],
      isSystem: true,
    }));

    const inserted = await Question.insertMany(docs);

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'question.bulk_imported',
      metadata: { subjectId, count: inserted.length },
    });

    return Response.json({ success: true, count: inserted.length }, { status: 201 });
  });
}

/** Bulk move or update difficulty for selected flashcards. */
export async function PATCH(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { ids, subjectId, difficulty } = bulkPatchSchema.parse(await req.json());

    const update: Record<string, unknown> = {};
    if (subjectId) update.subjectId = subjectId;
    if (difficulty) update.difficulty = difficulty;

    if (Object.keys(update).length === 0) {
      throw { status: 400, message: 'Provide subjectId or difficulty to update' };
    }

    const result = await Question.updateMany({ _id: { $in: ids } }, { $set: update });

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'question.bulk_updated',
      metadata: { count: result.modifiedCount, ...update },
    });

    return { success: true, modifiedCount: result.modifiedCount };
  });
}

/** Bulk delete selected flashcards. */
export async function DELETE(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { ids } = bulkDeleteSchema.parse(await req.json());
    const result = await Question.deleteMany({ _id: { $in: ids } });

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'question.bulk_deleted',
      metadata: { count: result.deletedCount },
    });

    return { success: true, deletedCount: result.deletedCount };
  });
}
