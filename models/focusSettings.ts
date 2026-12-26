import { Schema, model, models, type Document, type Types } from 'mongoose';
import type { FocusPreset } from './focusSession';

export type AmbientSoundMode = 'off' | 'brown' | 'rain';
export type LeaderboardDisplayMode = 'first_initial' | 'handle' | 'anonymous';

export interface IFocusSettings extends Document {
  userId: Types.ObjectId;
  dailyGoalMinutes: number;
  defaultPreset: FocusPreset;
  strictTabShield: boolean;
  ambientSound: AmbientSoundMode;
  leaderboardOptIn: boolean;
  leaderboardDisplay: LeaderboardDisplayMode;
  focusHandle: string;
  blockedDomains: string[];
  extensionTokenHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DEFAULT_BLOCKED_DOMAINS = [
  'youtube.com',
  'instagram.com',
  'x.com',
  'twitter.com',
  'reddit.com',
];

const focusSettingsSchema = new Schema<IFocusSettings>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    dailyGoalMinutes: { type: Number, default: 120, min: 15, max: 720 },
    defaultPreset: {
      type: String,
      enum: ['pomodoro', 'deep_work', 'oa_sprint', 'custom'],
      default: 'pomodoro',
    },
    strictTabShield: { type: Boolean, default: false },
    ambientSound: { type: String, enum: ['off', 'brown', 'rain'], default: 'off' },
    leaderboardOptIn: { type: Boolean, default: false, index: true },
    leaderboardDisplay: {
      type: String,
      enum: ['first_initial', 'handle', 'anonymous'],
      default: 'first_initial',
    },
    focusHandle: { type: String, default: '', trim: true, maxlength: 32 },
    blockedDomains: { type: [String], default: DEFAULT_BLOCKED_DOMAINS },
    extensionTokenHash: { type: String, index: true, sparse: true },
  },
  { timestamps: true }
);

export const FocusSettings =
  models.FocusSettings ||
  model<IFocusSettings>('FocusSettings', focusSettingsSchema, 'focus_settings');
