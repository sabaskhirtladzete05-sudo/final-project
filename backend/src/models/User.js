import mongoose from 'mongoose';

export const DAYS_OF_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const GOALS = ['strength', 'endurance', 'weight_loss', 'consistency'];
export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'];
export const ENVIRONMENTS = ['home', 'gym', 'hybrid'];
export const LANGUAGES = ['ka', 'en'];

const profileSchema = new mongoose.Schema(
  {
    goal: {
      type: String,
      enum: GOALS,
      default: 'consistency',
    },
    experienceLevel: {
      type: String,
      enum: EXPERIENCE_LEVELS,
      default: 'beginner',
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      default: 'home',
    },
    equipment: {
      type: [String],
      default: ['bodyweight'],
    },
    availableDays: {
      type: [String],
      enum: DAYS_OF_WEEK,
      default: ['mon', 'wed', 'fri'],
    },
    sessionDurationMin: {
      type: Number,
      min: 10,
      max: 180,
      default: 35,
    },
    baselineRecovery: {
      type: Number,
      min: 1,
      max: 10,
      default: 7,
    },
    mobilityFocus: {
      type: [String],
      default: [],
    },
    injuriesOrLimitations: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    language: {
      type: String,
      enum: LANGUAGES,
      default: 'ka',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    profile: {
      type: profileSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
