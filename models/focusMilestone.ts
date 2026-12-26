import { Schema, model, models, type Document, type Types } from 'mongoose';

export type MilestoneKind =
  | 'focus_hours'
  | 'problems_solved'
  | 'review_cards'
  | 'oa_completed'
  | 'streak_days';

export interface IFocusMilestone extends Document {
  userId: Types.ObjectId;
  title: string;
  kind: MilestoneKind;
  targetValue: number;
  currentValue: number;
  autoVerified: boolean;
  filterCategory?: string;
  deadline?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const focusMilestoneSchema = new Schema<IFocusMilestone>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    kind: {
      type: String,
      enum: ['focus_hours', 'problems_solved', 'review_cards', 'oa_completed', 'streak_days'],
      default: 'focus_hours',
      required: true,
    },
    targetValue: { type: Number, required: true, min: 1 },
    currentValue: { type: Number, default: 0, min: 0 },
    autoVerified: { type: Boolean, default: true },
    filterCategory: { type: String, default: '' },
    deadline: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

focusMilestoneSchema.index({ userId: 1, completedAt: 1, deadline: 1 });

export const FocusMilestone =
  models.FocusMilestone ||
  model<IFocusMilestone>('FocusMilestone', focusMilestoneSchema, 'focus_milestones');
