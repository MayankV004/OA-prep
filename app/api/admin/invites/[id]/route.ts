import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { withRole } from '@/lib/auth';
import { Invite, User } from '@/models';
import { recordActivity } from '@/lib/activity';
import { enqueueEmail } from '@/lib/qstash';
import dbConnect from '@/lib/db';
import { env } from '@/lib/config';

type Ctx = { params: Promise<{ id: string }> };

const TTL_HOURS = env.INVITE_TOKEN_TTL_HOURS;

/** Revoke a pending invite. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { id } = await params;

    const invite = await Invite.findById(id);
    if (!invite) throw { status: 404, message: 'Invite not found' };
    if (invite.status === 'accepted') {
      throw { status: 400, message: 'Accepted invites cannot be revoked' };
    }

    invite.status = 'revoked';
    await invite.save();

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'admin.invite.revoked',
      entity: { type: 'invite', id: invite._id.toString(), title: invite.email },
      metadata: { email: invite.email },
    });

    const safeInvite = invite.toObject();
    delete safeInvite.tokenHash;
    return { success: true, invite: safeInvite };
  });
}

/** Resend a pending invite with a fresh token hash and extended expiration. */
export async function POST(req: NextRequest, { params }: Ctx) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const { id } = await params;

    const invite = await Invite.findById(id);
    if (!invite) throw { status: 404, message: 'Invite not found' };
    if (invite.status !== 'pending') {
      throw { status: 400, message: 'Only pending invites can be resent' };
    }

    const token = crypto.randomBytes(32).toString('base64url');
    invite.tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    invite.sentAt = new Date();
    invite.expiresAt = new Date(Date.now() + TTL_HOURS * 3600 * 1000);
    await invite.save();

    const inviter = await User.findById(userId);
    await enqueueEmail({
      type: 'invite',
      to: invite.email,
      inviterName: inviter?.name ?? 'Admin',
      role: invite.role ?? 'user',
      token,
      expiresInHours: TTL_HOURS,
    });

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'admin.invite.resent',
      entity: { type: 'invite', id: invite._id.toString(), title: invite.email },
      metadata: { email: invite.email },
    });

    const safeInvite = invite.toObject();
    delete safeInvite.tokenHash;
    return { success: true, invite: safeInvite };
  });
}
