import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { FocusSettings, type IFocusSettings } from '@/models';
import { normalizeDomainInput } from '@/lib/focus/scoring';

const DEFAULT_BLOCKED = ['youtube.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com'];

const patchSettingsSchema = z.object({
  dailyGoalMinutes: z.number().int().min(15).max(720).optional(),
  defaultPreset: z.enum(['pomodoro', 'deep_work', 'oa_sprint', 'custom']).optional(),
  strictTabShield: z.boolean().optional(),
  ambientSound: z.enum(['off', 'brown', 'rain']).optional(),
  leaderboardOptIn: z.boolean().optional(),
  leaderboardDisplay: z.enum(['first_initial', 'handle', 'anonymous']).optional(),
  focusHandle: z.string().trim().max(32).optional(),
  blockedDomains: z.array(z.string().max(120)).max(50).optional(),
});

function serialize(doc: Partial<IFocusSettings> | null) {
  return {
    dailyGoalMinutes: doc?.dailyGoalMinutes ?? 120,
    defaultPreset: doc?.defaultPreset ?? 'pomodoro',
    strictTabShield: Boolean(doc?.strictTabShield),
    ambientSound: doc?.ambientSound ?? 'off',
    leaderboardOptIn: Boolean(doc?.leaderboardOptIn),
    leaderboardDisplay: doc?.leaderboardDisplay ?? 'first_initial',
    focusHandle: doc?.focusHandle ?? '',
    blockedDomains: doc?.blockedDomains ?? DEFAULT_BLOCKED,
    hasExtensionToken: Boolean(doc?.extensionTokenHash),
  };
}

export async function GET(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const doc = await FocusSettings.findOne({ userId: new mongoose.Types.ObjectId(userId) }).lean<IFocusSettings | null>();
    return { settings: serialize(doc) };
  });
}

export async function PATCH(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const parsed = patchSettingsSchema.parse(await req.json());

    const update: Record<string, unknown> = { ...parsed };
    if (parsed.blockedDomains !== undefined) {
      const normalized = [
        ...new Set(
          parsed.blockedDomains
            .map(normalizeDomainInput)
            .filter((d): d is string => Boolean(d))
        ),
      ];
      update.blockedDomains = normalized;
    }

    const updated = await FocusSettings.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(userId) },
      { $set: update },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean<IFocusSettings | null>();

    return { settings: serialize(updated) };
  });
}
