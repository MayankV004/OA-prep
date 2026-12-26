import { NextRequest } from 'next/server';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { withAuth } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { FocusSettings } from '@/models';

/** Generate a new pairing token for the companion Chrome extension (returned once, stored hashed). */
export async function POST(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const rawToken = `bigo_fx_${crypto.randomBytes(24).toString('base64url')}`;
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await FocusSettings.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(userId) },
      { $set: { extensionTokenHash: hash } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    return { token: rawToken };
  });
}

/** Revoke the active Chrome extension pairing token immediately. */
export async function DELETE(req: NextRequest) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    await FocusSettings.updateOne(
      { userId: new mongoose.Types.ObjectId(userId) },
      { $unset: { extensionTokenHash: 1 } }
    );
    return { success: true };
  });
}
