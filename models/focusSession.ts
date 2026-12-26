import { Schema, model, models, type Document, type Types } from 'mongoose';

export type FocusPreset = 'pomodoro' | 'deep_work' | 'oa_sprint' | 'custom';
export type FocusMode = 'focus' | 'break';
export type FocusCategory = 'dsa' | 'review' | 'cs_core' | 'oa' | 'general';
export type FocusStatus = 'active' | 'paused' | 'completed' | 'abandoned';

export interface IFocusTargetRef {
  type?: string;
  id?: string;
  label: string;
}

export interface IFocusSession extends Document {
  userId: Types.ObjectId;
  preset: FocusPreset;
  mode: FocusMode;
  category: FocusCategory;
  targetRef: IFocusTargetRef;
  plannedMinutes: number;
  activeSeconds: number;
  distractionCount: number;
  pairedActionsCount: number;
  status: FocusStatus;
  blockStrictMode: boolean;
  startedAt: Date;
  lastHeartbeatAt: Date;
  endedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const focusSessionSchema = new Schema<IFocusSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    preset: {
      type: String,
      enum: ['pomodoro', 'deep_work', 'oa_sprint', 'custom'],
      default: 'pomodoro',
    },
    mode: { type: String, enum: ['focus', 'break'], default: 'focus' },
    category: {
      type: String,
      enum: ['dsa', 'review', 'cs_core', 'oa', 'general'],
      default: 'dsa',
      index: true,
    },
    targetRef: {
      type: {
        type: String,
        default: '',
      },
      id: { type: String, default: '' },
      label: { type: String, default: 'Focus Session', trim: true },
    },
    plannedMinutes: { type: Number, required: true, min: 1, max: 240, default: 25 },
    activeSeconds: { type: Number, default: 0, min: 0 },
    distractionCount: { type: Number, default: 0, min: 0 },
    pairedActionsCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['active', 'paused', 'completed', 'abandoned'],
      default: 'active',
      index: true,
    },
    blockStrictMode: { type: Boolean, default: false },
    startedAt: { type: Date, default: Date.now, index: true },
    lastHeartbeatAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

focusSessionSchema.index({ userId: 1, startedAt: -1 });
focusSessionSchema.index({ userId: 1, status: 1 });
focusSessionSchema.index({ status: 1, mode: 1, startedAt: -1 });

export const FocusSession =
  models.FocusSession || model<IFocusSession>('FocusSession', focusSessionSchema, 'focus_sessions');
