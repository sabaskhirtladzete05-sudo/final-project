import mongoose from 'mongoose';
import { DAYS_OF_WEEK, ENVIRONMENTS, GOALS } from './User.js';

const exerciseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    sets: {
      type: Number,
      required: true,
      min: 1,
      max: 15,
    },
    reps: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    restSeconds: {
      type: Number,
      min: 0,
      max: 600,
      default: 60,
    },
    targetRpe: {
      type: Number,
      min: 1,
      max: 10,
      default: 7,
    },
    equipment: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'bodyweight',
    },
    isMobility: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: DAYS_OF_WEEK,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    focus: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    estimatedMinutes: {
      type: Number,
      min: 5,
      max: 180,
      default: 35,
    },
    warmupMinutes: {
      type: Number,
      min: 0,
      max: 30,
      default: 5,
    },
    cooldownMinutes: {
      type: Number,
      min: 0,
      max: 30,
      default: 5,
    },
    intensity: {
      type: String,
      enum: ['recovery', 'low', 'moderate', 'high'],
      default: 'moderate',
    },
    rpeCeiling: {
      type: Number,
      min: 1,
      max: 10,
      default: 7,
    },
    isActiveRest: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['planned', 'completed', 'partial', 'skipped', 'rescheduled'],
      default: 'planned',
    },
    mobilityNotes: {
      type: [String],
      default: [],
    },
    exercises: {
      type: [exerciseSchema],
      default: [],
    },
  },
  { _id: true }
);

const recalculationRecordSchema = new mongoose.Schema(
  {
    triggerType: {
      type: String,
      enum: ['missed_workout', 'low_sleep', 'low_energy', 'schedule_change', 'manual_adjustment'],
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    sleepScore: {
      type: Number,
      min: 1,
      max: 10,
    },
    energyLevel: {
      type: Number,
      min: 1,
      max: 10,
    },
    skippedSessionIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    aiSummary: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const workoutPlanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Plan title is required'],
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    weekStartDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'archived'],
      default: 'active',
      index: true,
    },
    source: {
      type: String,
      enum: ['manual', 'ai_generated', 'ai_recalculated', 'ai_next_week'],
      default: 'manual',
    },
    goalSnapshot: {
      type: String,
      enum: GOALS,
      default: 'consistency',
    },
    environmentSnapshot: {
      type: String,
      enum: ENVIRONMENTS,
      default: 'home',
    },
    summary: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    loadCeiling: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    adaptationNotes: {
      type: [String],
      default: [],
    },
    sessions: {
      type: [sessionSchema],
      default: [],
    },
    previousPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutPlan',
      default: null,
    },
    recalculationHistory: {
      type: [recalculationRecordSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

workoutPlanSchema.index({ user: 1, status: 1, createdAt: -1 });

export const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);
