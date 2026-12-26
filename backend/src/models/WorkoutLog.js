import mongoose from 'mongoose';

const workoutLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutPlan',
      default: null,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    sessionTitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    completionStatus: {
      type: String,
      enum: ['completed', 'partial', 'skipped'],
      required: [true, 'Completion status is required'],
    },
    perceivedEffort: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    energyLevel: {
      type: Number,
      min: 1,
      max: 10,
      required: [true, 'Energy level is required'],
    },
    sleepScore: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    durationMinutes: {
      type: Number,
      min: 0,
      max: 300,
      default: null,
    },
    skippedReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 800,
      default: '',
    },
    needsRecalculation: {
      type: Boolean,
      default: false,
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

workoutLogSchema.pre('save', function computeRecalcFlag(next) {
  const lowSleep = typeof this.sleepScore === 'number' && this.sleepScore <= 4;
  const lowEnergy = typeof this.energyLevel === 'number' && this.energyLevel <= 4;
  this.needsRecalculation = this.completionStatus === 'skipped' || lowSleep || lowEnergy;
  next();
});

workoutLogSchema.index({ user: 1, date: -1 });

export const WorkoutLog = mongoose.model('WorkoutLog', workoutLogSchema);
