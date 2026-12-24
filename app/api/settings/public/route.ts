import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { SiteSettings } from '@/models/siteSettings';

export const revalidate = 60;

export async function GET() {
  try {
    await dbConnect();
    const doc = await SiteSettings.findOne({ key: 'global' })
      .select(
        'siteName tagline supportEmail announcementEnabled announcementTone announcementMessage signupsOpen inviteOnly exportEnabled'
      )
      .lean();

    if (!doc) {
      return NextResponse.json({
        siteName: 'BigO',
        tagline: 'Master DSA Patterns & Core CS',
        supportEmail: '',
        announcementEnabled: false,
        announcementTone: 'info',
        announcementMessage: '',
        signupsOpen: true,
        inviteOnly: false,
        exportEnabled: true,
      });
    }

    return NextResponse.json({
      siteName: doc.siteName ?? 'BigO',
      tagline: doc.tagline ?? 'Master DSA Patterns & Core CS',
      supportEmail: doc.supportEmail ?? '',
      announcementEnabled: Boolean(doc.announcementEnabled),
      announcementTone: doc.announcementTone ?? 'info',
      announcementMessage: doc.announcementMessage ?? '',
      signupsOpen: doc.signupsOpen ?? true,
      inviteOnly: Boolean(doc.inviteOnly),
      exportEnabled: doc.exportEnabled ?? true,
    });
  } catch {
    return NextResponse.json({
      siteName: 'BigO',
      announcementEnabled: false,
      announcementTone: 'info',
      announcementMessage: '',
      signupsOpen: true,
      inviteOnly: false,
      exportEnabled: true,
    });
  }
}
