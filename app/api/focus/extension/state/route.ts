import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { withPublic } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import dbConnect from '@/lib/db';
import { FocusSession, FocusSettings, type IFocusSession, type IFocusSettings } from '@/models';

const DEFAULT_BLOCKED = ['youtube.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com'];

/**
 * Token-authenticated read endpoint for the companion MV3 Chrome extension.
 * Returns only session block state (no user PII, emails, or cookies).
 */
export async function GET(req: NextRequest) {
  return withPublic(req, 'extension:focus-block-state', async () => {
    const rl = await checkRateLimit(req, {
      keyPrefix: 'focus-ext-state',
      max: 60,
      windowMs: 60 * 1000,
    });
    if (!rl.success && rl.response) return rl.response;

    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token || !token.startsWith('bigo_fx_')) {
      return Response.json({ error: { message: 'Missing or invalid pairing token' } }, { status: 401 });
    }

    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await dbConnect();

    const settings = await FocusSettings.findOne({ extensionTokenHash: hash })
      .select('userId blockedDomains strictTabShield -_id')
      .lean<IFocusSettings | null>();

    if (!settings) {
      return Response.json({ error: { message: 'Pairing token revoked or unknown' } }, { status: 401 });
    }

    const session = await FocusSession.findOne({
      userId: settings.userId,
      status: 'active',
    })
      .select('mode startedAt plannedMinutes activeSeconds targetRef blockStrictMode -_id')
      .sort({ startedAt: -1 })
      .lean<IFocusSession | null>();

    if (!session) {
      return {
        active: false,
        mode: 'focus',
        endsAt: null,
        taskLabel: '',
        strictMode: Boolean(settings.strictTabShield),
        blockedDomains: settings.blockedDomains ?? DEFAULT_BLOCKED,
      };
    }

    const remainingSec = Math.max(0, session.plannedMinutes * 60 - (session.activeSeconds || 0));
    const endsAt = new Date(Date.now() + remainingSec * 1000).toISOString();

    return {
      active: session.mode === 'focus' && remainingSec > 0,
      mode: session.mode,
      endsAt,
      taskLabel: session.targetRef?.label || 'Focus Session',
      strictMode: Boolean(session.blockStrictMode || settings.strictTabShield),
      blockedDomains: settings.blockedDomains ?? DEFAULT_BLOCKED,
    };
  });
}
