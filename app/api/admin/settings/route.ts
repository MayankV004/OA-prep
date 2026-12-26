import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { withRole } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from '@/lib/site-settings';
import { SiteSettings } from '@/models/siteSettings';
import { recordActivity } from '@/lib/activity';

const patchSettingsSchema = z.object({
  siteName: z.string().min(1).max(80).optional(),
  tagline: z.string().max(160).optional(),
  supportEmail: z.string().email().or(z.literal('')).optional(),
  announcementEnabled: z.boolean().optional(),
  announcementTone: z.enum(['info', 'warning', 'success']).optional(),
  announcementMessage: z.string().max(280).optional(),
  signupsOpen: z.boolean().optional(),
  inviteOnly: z.boolean().optional(),
  exportEnabled: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  return withRole(req, 'admin', async () => {
    const data = await getSiteSettings();
    return { data };
  });
}

export async function PATCH(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const parsed = patchSettingsSchema.parse(await req.json());

    const updated = await SiteSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: { ...parsed, updatedBy: userId } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'settings.updated',
      entity: { type: 'settings', id: userId, title: 'Global Site Settings Updated' },
      metadata: { fields: Object.keys(parsed) },
    });

    revalidatePath('/api/settings/public');

    return {
      success: true,
      data: {
        siteName: updated?.siteName ?? DEFAULT_SITE_SETTINGS.siteName,
        tagline: updated?.tagline ?? DEFAULT_SITE_SETTINGS.tagline,
        supportEmail: updated?.supportEmail ?? DEFAULT_SITE_SETTINGS.supportEmail,
        announcementEnabled: Boolean(updated?.announcementEnabled),
        announcementTone: updated?.announcementTone ?? 'info',
        announcementMessage: updated?.announcementMessage ?? '',
        signupsOpen: updated?.signupsOpen ?? true,
        inviteOnly: Boolean(updated?.inviteOnly),
        exportEnabled: updated?.exportEnabled ?? true,
        updatedAt: updated?.updatedAt,
        updatedBy: updated?.updatedBy,
      },
    };
  });
}
