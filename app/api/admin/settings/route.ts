import { NextRequest } from 'next/server';
import { z } from 'zod';
import { withRole } from '@/lib/auth';
import dbConnect from '@/lib/db';
import { SiteSettings } from '@/models/siteSettings';
import { recordActivity } from '@/lib/activity';

const DEFAULT_SETTINGS = {
  siteName: 'BigO',
  tagline: 'Master DSA Patterns & Core CS',
  supportEmail: '',
  announcementEnabled: false,
  announcementTone: 'info' as const,
  announcementMessage: '',
  signupsOpen: true,
  inviteOnly: false,
  exportEnabled: true,
};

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
    await dbConnect();
    const doc = await SiteSettings.findOne({ key: 'global' }).lean();
    if (!doc) {
      return { data: DEFAULT_SETTINGS };
    }
    return {
      data: {
        siteName: doc.siteName ?? DEFAULT_SETTINGS.siteName,
        tagline: doc.tagline ?? DEFAULT_SETTINGS.tagline,
        supportEmail: doc.supportEmail ?? DEFAULT_SETTINGS.supportEmail,
        announcementEnabled: Boolean(doc.announcementEnabled),
        announcementTone: doc.announcementTone ?? 'info',
        announcementMessage: doc.announcementMessage ?? '',
        signupsOpen: doc.signupsOpen ?? true,
        inviteOnly: Boolean(doc.inviteOnly),
        exportEnabled: doc.exportEnabled ?? true,
        updatedAt: doc.updatedAt,
        updatedBy: doc.updatedBy,
      },
    };
  });
}

export async function PATCH(req: NextRequest) {
  return withRole(req, 'admin', async ({ userId }) => {
    await dbConnect();
    const parsed = patchSettingsSchema.parse(await req.json());

    const updated = await SiteSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: { ...parsed, updatedBy: userId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    recordActivity({
      actorId: userId,
      targetUserId: userId,
      kind: 'settings.updated',
      entity: { type: 'settings', id: userId, title: 'Global Site Settings Updated' },
      metadata: { fields: Object.keys(parsed) },
    });

    return {
      success: true,
      data: {
        siteName: updated?.siteName ?? DEFAULT_SETTINGS.siteName,
        tagline: updated?.tagline ?? DEFAULT_SETTINGS.tagline,
        supportEmail: updated?.supportEmail ?? DEFAULT_SETTINGS.supportEmail,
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
