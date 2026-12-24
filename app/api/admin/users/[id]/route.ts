import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { withRole, invalidateUserSessionCache } from '@/lib/auth';
import {
  Activity,
  AssessmentSubmission,
  Feedback,
  Subscription,
  User,
  UserCpProfile,
  UserProgress,
} from '@/models';
import { userUpdateSchema } from '@/lib/zod';
import { recordActivity } from '@/lib/activity';
import dbConnect from '@/lib/db';
import { z } from 'zod';

type Ctx = { params: Promise<{ id: string }> };

export const dynamic = 'force-dynamic';

const extendedUserPatchSchema = userUpdateSchema.extend({
  aiCreditsQuota: z.number().min(0).max(100000).optional(),
  resetAiCredits: z.boolean().optional(),
});

export async function GET(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async () => {
    await dbConnect();
    const { id } = await params;
    const uid = mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id;

    const user = await User.findById(id).select('-hashedPassword -__v -password -secret -token');
    if (!user) throw { status: 404, message: 'User not found' };

    const [
      totalProblems,
      completedProblems,
      revisionCount,
      notesCount,
      subscription,
      cpProfile,
      recentSubmissions,
      feedbackItems,
      recentActivity,
    ] = await Promise.all([
      UserProgress.countDocuments({ userId: uid }),
      UserProgress.countDocuments({ userId: uid, completed: true }),
      UserProgress.countDocuments({ userId: uid, revision: true }),
      UserProgress.countDocuments({ userId: uid, userNotes: { $exists: true, $ne: '' } }),
      Subscription.findOne({ userId: uid }).lean(),
      UserCpProfile.findOne({ userId: uid }).lean(),
      AssessmentSubmission.find({ userId: uid })
        .populate('assessmentId', 'title company slug difficulty')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Feedback.find({
        $or: [{ userId: uid }, { email: user.email?.toLowerCase() }],
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Activity.find({ targetUserId: uid }).sort({ createdAt: -1 }).limit(15).lean(),
    ]);

    const userObj = user.toObject();
    delete userObj.hashedPassword;
    delete userObj.password;
    delete userObj.__v;

    return {
      ...userObj,
      totalProblems,
      completedProblems,
      revisionCount,
      notesCount,
      subscription: subscription ?? null,
      cpProfile: cpProfile ?? null,
      recentSubmissions,
      feedbackItems,
      recentActivity,
    };
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async ({ userId: actorId }) => {
    await dbConnect();
    const { id } = await params;
    const uid = mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id;

    const user = await User.findById(id);
    if (!user) throw { status: 404, message: 'User not found' };

    const { aiCreditsQuota, resetAiCredits, ...userFields } = extendedUserPatchSchema.parse(
      await req.json()
    );

    const wasDisabled = user.disabled;
    Object.assign(user, userFields);
    await user.save();

    if (aiCreditsQuota !== undefined || resetAiCredits) {
      const subPatch: Record<string, unknown> = {};
      if (aiCreditsQuota !== undefined) subPatch.aiCreditsQuota = aiCreditsQuota;
      if (resetAiCredits) subPatch.aiCreditsUsed = 0;

      await Subscription.findOneAndUpdate(
        { userId: uid },
        { $set: subPatch },
        { upsert: true, setDefaultsOnInsert: true }
      );
    }

    if (userFields.disabled !== undefined && userFields.disabled !== wasDisabled) {
      invalidateUserSessionCache(id);
      recordActivity({
        actorId,
        targetUserId: id,
        kind: userFields.disabled ? 'admin.user.disabled' : 'admin.user.enabled',
      });
    } else if (Object.keys(userFields).length > 0 || aiCreditsQuota !== undefined || resetAiCredits) {
      recordActivity({
        actorId,
        targetUserId: id,
        kind: 'admin.user.updated',
        metadata: {
          fields: [
            ...Object.keys(userFields),
            ...(aiCreditsQuota !== undefined ? ['aiCreditsQuota'] : []),
            ...(resetAiCredits ? ['resetAiCredits'] : []),
          ],
        },
      });
    }

    const userObj = user.toObject();
    delete userObj.hashedPassword;
    delete userObj.password;
    delete userObj.__v;
    return userObj;
  });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async ({ userId: actorId }) => {
    await dbConnect();
    const { id } = await params;
    if (id === actorId) throw { status: 400, message: 'Cannot delete yourself' };

    const user = await User.findById(id);
    if (!user) throw { status: 404, message: 'User not found' };

    const wipe = new URL(req.url).searchParams.get('wipe') === 'true';
    if (wipe) {
      await User.findByIdAndDelete(id);
    } else {
      user.disabled = true;
      await user.save();
    }
    invalidateUserSessionCache(id);

    recordActivity({
      actorId,
      targetUserId: id,
      kind: 'admin.user.deleted',
      metadata: { wipe },
    });
    return new Response(null, { status: 204 });
  });
}
