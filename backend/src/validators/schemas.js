import { z } from 'zod';
import { DAYS_OF_WEEK, ENVIRONMENTS, EXPERIENCE_LEVELS, GOALS, LANGUAGES } from '../models/User.js';

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid ID');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Please provide a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  profile: z
    .object({
      goal: z.enum(GOALS).optional(),
      experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
      environment: z.enum(ENVIRONMENTS).optional(),
      equipment: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
      availableDays: z.array(z.enum(DAYS_OF_WEEK)).min(1).max(7).optional(),
      sessionDurationMin: z.number().int().min(10).max(180).optional(),
      baselineRecovery: z.number().int().min(1).max(10).optional(),
      mobilityFocus: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
      injuriesOrLimitations: z.string().trim().max(500).optional(),
      language: z.enum(LANGUAGES).optional(),
    })
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  goal: z.enum(GOALS).optional(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
  environment: z.enum(ENVIRONMENTS).optional(),
  equipment: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  availableDays: z.array(z.enum(DAYS_OF_WEEK)).min(1).max(7).optional(),
  sessionDurationMin: z.number().int().min(10).max(180).optional(),
  baselineRecovery: z.number().int().min(1).max(10).optional(),
  mobilityFocus: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  injuriesOrLimitations: z.string().trim().max(500).optional(),
  language: z.enum(LANGUAGES).optional(),
});

export const exerciseSchema = z.object({
  name: z.string().trim().min(1).max(140),
  sets: z.number().int().min(1).max(15),
  reps: z.string().trim().min(1).max(60),
  restSeconds: z.number().int().min(0).max(600).default(60),
  targetRpe: z.number().min(1).max(10).default(7),
  equipment: z.string().trim().max(80).default('bodyweight'),
  isMobility: z.boolean().default(false),
  notes: z.string().trim().max(400).default(''),
});

export const sessionSchema = z.object({
  day: z.enum(DAYS_OF_WEEK),
  title: z.string().trim().min(1).max(140),
  focus: z.string().trim().max(200).default(''),
  estimatedMinutes: z.number().int().min(5).max(180).default(35),
  warmupMinutes: z.number().int().min(0).max(30).default(5),
  cooldownMinutes: z.number().int().min(0).max(30).default(5),
  intensity: z.enum(['recovery', 'low', 'moderate', 'high']).default('moderate'),
  rpeCeiling: z.number().min(1).max(10).default(7),
  isActiveRest: z.boolean().default(false),
  status: z.enum(['planned', 'completed', 'partial', 'skipped', 'rescheduled']).default('planned'),
  mobilityNotes: z.array(z.string().trim().max(300)).max(10).default([]),
  exercises: z.array(exerciseSchema).max(20).default([]),
});

export const createPlanSchema = z.object({
  title: z.string().trim().min(2).max(160),
  weekStartDate: z.coerce.date().optional(),
  status: z.enum(['active', 'completed', 'archived']).default('active'),
  goalSnapshot: z.enum(GOALS).optional(),
  environmentSnapshot: z.enum(ENVIRONMENTS).optional(),
  summary: z.string().trim().max(1500).default(''),
  loadCeiling: z.string().trim().max(500).default(''),
  adaptationNotes: z.array(z.string().trim().max(400)).max(15).default([]),
  sessions: z.array(sessionSchema).min(1, 'Plan must include at least one session').max(14),
});

export const updatePlanSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  weekStartDate: z.coerce.date().optional(),
  status: z.enum(['active', 'completed', 'archived']).optional(),
  summary: z.string().trim().max(1500).optional(),
  loadCeiling: z.string().trim().max(500).optional(),
  adaptationNotes: z.array(z.string().trim().max(400)).max(15).optional(),
  sessions: z.array(sessionSchema).min(1).max(14).optional(),
});

export const updateSessionSchema = z.object({
  status: z.enum(['planned', 'completed', 'partial', 'skipped', 'rescheduled']).optional(),
  title: z.string().trim().min(1).max(140).optional(),
  estimatedMinutes: z.number().int().min(5).max(180).optional(),
  intensity: z.enum(['recovery', 'low', 'moderate', 'high']).optional(),
  rpeCeiling: z.number().min(1).max(10).optional(),
  mobilityNotes: z.array(z.string().trim().max(300)).max(10).optional(),
  exercises: z.array(exerciseSchema).max(20).optional(),
});

export const createLogSchema = z
  .object({
    plan: objectIdString.optional().nullable(),
    sessionId: objectIdString.optional().nullable(),
    sessionTitle: z.string().trim().max(160).optional(),
    date: z.coerce.date().optional(),
    completionStatus: z.enum(['completed', 'partial', 'skipped']),
    perceivedEffort: z.number().min(1).max(10).optional().nullable(),
    energyLevel: z.number().int().min(1).max(10),
    sleepScore: z.number().int().min(1).max(10).optional().nullable(),
    durationMinutes: z.number().int().min(0).max(300).optional().nullable(),
    skippedReason: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(800).optional(),
  })
  .refine(
    (data) => data.completionStatus === 'skipped' || typeof data.perceivedEffort === 'number',
    {
      message: 'perceivedEffort (RPE 1-10) is required when workout is completed or partial',
      path: ['perceivedEffort'],
    }
  );

export const updateLogSchema = z.object({
  completionStatus: z.enum(['completed', 'partial', 'skipped']).optional(),
  perceivedEffort: z.number().min(1).max(10).optional().nullable(),
  energyLevel: z.number().int().min(1).max(10).optional(),
  sleepScore: z.number().int().min(1).max(10).optional().nullable(),
  durationMinutes: z.number().int().min(0).max(300).optional().nullable(),
  skippedReason: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(800).optional(),
});

export const generatePlanSchema = z.object({
  goal: z.enum(GOALS).optional(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
  environment: z.enum(ENVIRONMENTS).optional(),
  equipment: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  availableDays: z.array(z.enum(DAYS_OF_WEEK)).min(1).max(7).optional(),
  sessionDurationMin: z.number().int().min(10).max(180).optional(),
  baselineRecovery: z.number().int().min(1).max(10).optional(),
  mobilityFocus: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  injuriesOrLimitations: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(500).optional(),
  language: z.enum(LANGUAGES).optional(),
  weekStartDate: z.coerce.date().optional(),
  save: z.boolean().default(true),
});

export const recalculatePlanSchema = z.object({
  planId: objectIdString.optional(),
  triggerType: z.enum([
    'missed_workout',
    'low_sleep',
    'low_energy',
    'schedule_change',
    'manual_adjustment',
  ]),
  reason: z.string().trim().min(2, 'Please describe why the plan should adapt').max(500),
  skippedSessionIds: z.array(objectIdString).max(7).default([]),
  sleepScore: z.number().int().min(1).max(10).optional(),
  energyLevel: z.number().int().min(1).max(10).optional(),
  availableDaysOverride: z.array(z.enum(DAYS_OF_WEEK)).min(1).max(7).optional(),
  sessionDurationOverride: z.number().int().min(10).max(180).optional(),
  language: z.enum(LANGUAGES).optional(),
});

export const nextWeekSchema = z.object({
  planId: objectIdString.optional(),
  notes: z.string().trim().max(500).optional(),
  language: z.enum(LANGUAGES).optional(),
  save: z.boolean().default(true),
});

export const insightSchema = z.object({
  periodDays: z.number().int().min(3).max(180).default(14),
  language: z.enum(LANGUAGES).optional(),
});
