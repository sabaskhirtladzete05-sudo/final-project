import mongoose from 'mongoose';

const metricsSnapshotSchema = new mongoose.Schema(
  {
    totalLogs: { type: Number, default: 0 },
    completedCount: { type: Number, default: 0 },
    partialCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
    completionRate: { type: Number, default: 0 },
    avgRpe: { type: Number, default: null },
    avgEnergy: { type: Number, default: null },
    avgSleep: { type: Number, default: null },
    streakDays: { type: Number, default: 0 },
    totalMinutes: { type: Number, default: 0 },
  },
  { _id: false }
);

const progressInsightSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    periodDays: {
      type: Number,
      min: 3,
      max: 180,
      default: 14,
    },
    metricsSnapshot: {
      type: metricsSnapshotSchema,
      default: () => ({}),
    },
    headline: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    wins: {
      type: [String],
      default: [],
    },
    watchouts: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
    nextWeekStrategy: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    generatedBy: {
      type: String,
      enum: ['gemini'],
      default: 'gemini',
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

progressInsightSchema.index({ user: 1, createdAt: -1 });

export const ProgressInsight = mongoose.model('ProgressInsight', progressInsightSchema);
