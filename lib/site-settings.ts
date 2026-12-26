import dbConnect from '@/lib/db';
import { SiteSettings, type AnnouncementTone } from '@/models/siteSettings';

export interface SiteSettingsSnapshot {
  siteName: string;
  tagline: string;
  supportEmail: string;
  announcementEnabled: boolean;
  announcementTone: AnnouncementTone;
  announcementMessage: string;
  signupsOpen: boolean;
  inviteOnly: boolean;
  exportEnabled: boolean;
  updatedAt?: Date;
  updatedBy?: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsSnapshot = {
  siteName: 'BigO',
  tagline: 'Master DSA Patterns & Core CS',
  supportEmail: '',
  announcementEnabled: false,
  announcementTone: 'info',
  announcementMessage: '',
  signupsOpen: true,
  inviteOnly: false,
  exportEnabled: true,
};

export async function getSiteSettings(): Promise<SiteSettingsSnapshot> {
  try {
    await dbConnect();
    const doc = await SiteSettings.findOne({ key: 'global' }).lean();
    if (!doc) return { ...DEFAULT_SITE_SETTINGS };
    return {
      siteName: doc.siteName ?? DEFAULT_SITE_SETTINGS.siteName,
      tagline: doc.tagline ?? DEFAULT_SITE_SETTINGS.tagline,
      supportEmail: doc.supportEmail ?? DEFAULT_SITE_SETTINGS.supportEmail,
      announcementEnabled: Boolean(doc.announcementEnabled),
      announcementTone: doc.announcementTone ?? 'info',
      announcementMessage: doc.announcementMessage ?? '',
      signupsOpen: doc.signupsOpen ?? true,
      inviteOnly: Boolean(doc.inviteOnly),
      exportEnabled: doc.exportEnabled ?? true,
      updatedAt: doc.updatedAt,
      updatedBy: doc.updatedBy,
    };
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}
