import { NextResponse } from 'next/server';
import { getSiteSettings } from '@/lib/site-settings';

export const revalidate = 60;

export async function GET() {
  const s = await getSiteSettings();
  return NextResponse.json({
    siteName: s.siteName,
    tagline: s.tagline,
    supportEmail: s.supportEmail,
    announcementEnabled: s.announcementEnabled,
    announcementTone: s.announcementTone,
    announcementMessage: s.announcementMessage,
    signupsOpen: s.signupsOpen,
    inviteOnly: s.inviteOnly,
    exportEnabled: s.exportEnabled,
  });
}
