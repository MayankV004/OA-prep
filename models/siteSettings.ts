import { Schema, model, models, type Document } from 'mongoose';

export type AnnouncementTone = 'info' | 'warning' | 'success';

export interface ISiteSettings extends Document {
  key: string;
  siteName: string;
  tagline: string;
  supportEmail: string;
  announcementEnabled: boolean;
  announcementTone: AnnouncementTone;
  announcementMessage: string;
  signupsOpen: boolean;
  inviteOnly: boolean;
  exportEnabled: boolean;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'global', index: true },
    siteName: { type: String, default: 'BigO', trim: true },
    tagline: { type: String, default: 'Master DSA Patterns & Core CS', trim: true },
    supportEmail: { type: String, default: '', trim: true },
    announcementEnabled: { type: Boolean, default: false },
    announcementTone: {
      type: String,
      enum: ['info', 'warning', 'success'],
      default: 'info',
    },
    announcementMessage: { type: String, default: '', trim: true },
    signupsOpen: { type: Boolean, default: true },
    inviteOnly: { type: Boolean, default: false },
    exportEnabled: { type: Boolean, default: true },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

export const SiteSettings =
  models.SiteSettings || model<ISiteSettings>('SiteSettings', siteSettingsSchema, 'site_settings');
