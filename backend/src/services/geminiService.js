import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { DAYS_OF_WEEK } from '../models/User.js';

let aiClient = null;

function getClient() {
  if (!env.geminiApiKey) {
    throw new ApiError(
      503,
      'Gemini AI is not configured on the server. Set GEMINI_API_KEY in backend/.env.'
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return aiClient;
}

export function isGeminiConfigured() {
  return Boolean(env.geminiApiKey);
}

const workoutPlanResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
    loadCeiling: { type: Type.STRING },
    adaptationNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    sessions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: {
            type: Type.STRING,
            enum: DAYS_OF_WEEK,
          },
          title: { type: Type.STRING },
          focus: { type: Type.STRING },
          estimatedMinutes: { type: Type.INTEGER },
          warmupMinutes: { type: Type.INTEGER },
          cooldownMinutes: { type: Type.INTEGER },
          intensity: {
            type: Type.STRING,
            enum: ['recovery', 'low', 'moderate', 'high'],
          },
          rpeCeiling: { type: Type.NUMBER },
          isActiveRest: { type: Type.BOOLEAN },
          mobilityNotes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                sets: { type: Type.INTEGER },
                reps: { type: Type.STRING },
                restSeconds: { type: Type.INTEGER },
                targetRpe: { type: Type.NUMBER },
                equipment: { type: Type.STRING },
                isMobility: { type: Type.BOOLEAN },
                notes: { type: Type.STRING },
              },
              required: ['name', 'sets', 'reps', 'restSeconds', 'targetRpe', 'equipment', 'isMobility'],
            },
          },
        },
        required: [
          'day',
          'title',
          'focus',
          'estimatedMinutes',
          'intensity',
          'rpeCeiling',
          'isActiveRest',
          'mobilityNotes',
          'exercises',
        ],
      },
    },
  },
  required: ['title', 'summary', 'loadCeiling', 'adaptationNotes', 'sessions'],
};

const insightResponseSchema = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    summary: { type: Type.STRING },
    wins: { type: Type.ARRAY, items: { type: Type.STRING } },
    watchouts: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
    nextWeekStrategy: { type: Type.STRING },
  },
  required: ['headline', 'summary', 'wins', 'watchouts', 'recommendations', 'nextWeekStrategy'],
};

const parsedPlanValidator = z.object({
  title: z.string().min(1).max(160),
  summary: z.string().max(1500).default(''),
  loadCeiling: z.string().max(500).default(''),
  adaptationNotes: z.array(z.string().max(400)).default([]),
  sessions: z
    .array(
      z.object({
        day: z.enum(DAYS_OF_WEEK),
        title: z.string().min(1).max(140),
        focus: z.string().max(200).default(''),
        estimatedMinutes: z.coerce.number().int().min(5).max(180).default(35),
        warmupMinutes: z.coerce.number().int().min(0).max(30).default(5),
        cooldownMinutes: z.coerce.number().int().min(0).max(30).default(5),
        intensity: z.enum(['recovery', 'low', 'moderate', 'high']).default('moderate'),
        rpeCeiling: z.coerce.number().min(1).max(10).default(7),
        isActiveRest: z.boolean().default(false),
        mobilityNotes: z.array(z.string().max(300)).default([]),
        exercises: z
          .array(
            z.object({
              name: z.string().min(1).max(140),
              sets: z.coerce.number().int().min(1).max(15),
              reps: z.string().min(1).max(60),
              restSeconds: z.coerce.number().int().min(0).max(600).default(60),
              targetRpe: z.coerce.number().min(1).max(10).default(7),
              equipment: z.string().max(80).default('bodyweight'),
              isMobility: z.boolean().default(false),
              notes: z.string().max(400).optional().default(''),
            })
          )
          .default([]),
      })
    )
    .min(1),
});

const parsedInsightValidator = z.object({
  headline: z.string().min(1).max(240),
  summary: z.string().min(1).max(1500),
  wins: z.array(z.string().max(400)).default([]),
  watchouts: z.array(z.string().max(400)).default([]),
  recommendations: z.array(z.string().max(400)).default([]),
  nextWeekStrategy: z.string().max(1000).default(''),
});

const languageInstruction = (lang) =>
  lang === 'ka'
    ? 'Write all human-readable text values (title, summary, loadCeiling, adaptationNotes, session titles, focus, mobilityNotes, exercise names/notes, headline, wins, watchouts, recommendations, nextWeekStrategy) in natural, clear Georgian (ქართული ენა). Keep JSON keys and enum values exactly in English as required by the schema.'
    : 'Write all human-readable text values in concise, practical English.';

async function callGeminiJson({ systemInstruction, prompt, responseSchema }) {
  const client = getClient();
  const maxAttempts = 2;

  let response;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      response = await client.models.generateContent({
        model: env.geminiModel,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.4,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      break;
    } catch (err) {
      const msg = err?.message || String(err);
      const isTransient = err?.status === 503 || msg.includes('"code":503') || msg.includes('UNAVAILABLE');
      if (isTransient && attempt < maxAttempts) {
        console.warn(`[Gemini API] Transient 503 on attempt ${attempt}; retrying in 1.5s...`);
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      console.error('[Gemini API Error]', msg);
      throw new ApiError(502, 'Failed to generate adaptive coaching response from Gemini AI.', {
        providerError: env.isProduction ? undefined : msg,
      });
    }
  }

  const rawText = response?.text;
  if (!rawText) {
    throw new ApiError(502, 'Gemini AI returned an empty response.');
  }

  try {
    return JSON.parse(rawText);
  } catch {
    throw new ApiError(502, 'Gemini AI returned malformed JSON.');
  }
}

const SYSTEM_INSTRUCTION = `You are FitPulse AI, an evidence-based adaptive strength and conditioning coach designed for busy professionals and students.
Core principles:
1. Consistency beats perfection — build realistic, sustainable plans that fit the user's exact time budget and equipment.
2. Never prescribe guilt or punitive "make-up" sessions. When a workout is missed or sleep/energy is low, redistribute load sensibly with appropriate RPE ceilings and mobility work.
3. Respect injuries, limitations, and baseline recovery scores strictly.
4. Keep exercise counts realistic for the stated duration (typically 4-6 exercises for 30-45 minutes, including warm-up/mobility).
5. Always return valid JSON strictly matching the requested schema.`;

export async function generateWeeklyPlan({ profile, notes = '', language }) {
  const lang = language || profile.language || 'ka';
  const prompt = `Create a structured weekly workout plan for this user.
${languageInstruction(lang)}

User Context:
- Goal: ${profile.goal}
- Experience Level: ${profile.experienceLevel}
- Training Environment: ${profile.environment}
- Available Equipment: ${(profile.equipment || []).join(', ') || 'bodyweight'}
- Available Days: ${(profile.availableDays || []).join(', ')}
- Max Session Duration: ${profile.sessionDurationMin} minutes
- Baseline Recovery (1-10): ${profile.baselineRecovery}
- Mobility Focus Areas: ${(profile.mobilityFocus || []).join(', ') || 'general mobility'}
- Injuries/Limitations: ${profile.injuriesOrLimitations || 'none reported'}
- Extra User Notes: ${notes || 'none'}

Instructions:
- Create one session for each available day (using exact enum values: mon, tue, wed, thu, fri, sat, sun).
- Optionally include 1 short active rest / mobility session if helpful and within recovery capacity.
- Every session's estimatedMinutes must fit within ${profile.sessionDurationMin} minutes (plus note warmup/cooldown).
- Include a clear loadCeiling summarizing weekly intensity guidance (e.g., RPE limits to prevent burnout).`;

  const raw = await callGeminiJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    prompt,
    responseSchema: workoutPlanResponseSchema,
  });

  const validated = parsedPlanValidator.safeParse(raw);
  if (!validated.success) {
    throw new ApiError(502, 'Gemini AI plan output did not match expected schema.', validated.error.issues);
  }
  return validated.data;
}

export async function recalculatePlan({
  plan,
  profile,
  triggerType,
  reason,
  skippedSessionIds = [],
  sleepScore,
  energyLevel,
  availableDaysOverride,
  sessionDurationOverride,
  language,
}) {
  const lang = language || profile.language || 'ka';
  const compactSessions = plan.sessions.map((s) => ({
    id: String(s._id),
    day: s.day,
    title: s.title,
    focus: s.focus,
    status: s.status,
    estimatedMinutes: s.estimatedMinutes,
    intensity: s.intensity,
    rpeCeiling: s.rpeCeiling,
    isActiveRest: s.isActiveRest,
    exercises: s.exercises.map((e) => ({
      name: e.name,
      sets: e.sets,
      reps: e.reps,
      restSeconds: e.restSeconds,
      targetRpe: e.targetRpe,
      equipment: e.equipment,
      isMobility: e.isMobility,
    })),
  }));

  const prompt = `Adapt and recalculate this existing weekly workout plan in real time so the user stays consistent without burnout or guilt.
${languageInstruction(lang)}

Adaptation Trigger:
- Trigger Type: ${triggerType}
- User Reason / Context: ${reason}
- Marked Skipped Session IDs: ${skippedSessionIds.join(', ') || 'none'}
- Sleep Score (1-10): ${sleepScore ?? 'not provided'}
- Energy Level (1-10): ${energyLevel ?? 'not provided'}
- Available Days Override: ${availableDaysOverride ? availableDaysOverride.join(', ') : 'keep existing remaining days'}
- Session Duration Override: ${sessionDurationOverride ? `${sessionDurationOverride} min` : `${profile.sessionDurationMin} min`}

User Profile:
- Goal: ${profile.goal}
- Experience: ${profile.experienceLevel}
- Environment: ${profile.environment}
- Equipment: ${(profile.equipment || []).join(', ') || 'bodyweight'}
- Mobility Focus: ${(profile.mobilityFocus || []).join(', ') || 'general'}
- Injuries/Limitations: ${profile.injuriesOrLimitations || 'none'}

Current Plan ("${plan.title}"):
${JSON.stringify(compactSessions, null, 2)}

Rules for recalculation:
- Redistribute key muscle group volume across the remaining available days rather than cramming everything into one punishing day.
- If sleepScore <= 4 or energyLevel <= 4, lower rpeCeiling (e.g., to 6-7), swap one high-intensity block for moderate/low or active recovery mobility, and shorten sets slightly.
- Explain every meaningful adjustment clearly inside adaptationNotes so the user understands WHY the plan adapted.`;

  const raw = await callGeminiJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    prompt,
    responseSchema: workoutPlanResponseSchema,
  });

  const validated = parsedPlanValidator.safeParse(raw);
  if (!validated.success) {
    throw new ApiError(
      502,
      'Gemini AI recalculation output did not match expected schema.',
      validated.error.issues
    );
  }
  return validated.data;
}

export async function generateNextWeekPlan({
  previousPlan,
  recentLogs,
  metrics,
  profile,
  notes = '',
  language,
}) {
  const lang = language || profile.language || 'ka';
  const compactLogs = recentLogs.slice(0, 20).map((log) => ({
    date: new Date(log.date).toISOString().slice(0, 10),
    sessionTitle: log.sessionTitle,
    status: log.completionStatus,
    rpe: log.perceivedEffort,
    energy: log.energyLevel,
    sleep: log.sleepScore,
    durationMin: log.durationMinutes,
    notes: log.notes,
  }));

  const prompt = `Build next week's evolved workout plan based on the user's ACTUAL results from the previous week (not starting from scratch).
${languageInstruction(lang)}

User Profile:
- Goal: ${profile.goal}
- Experience: ${profile.experienceLevel}
- Environment: ${profile.environment}
- Equipment: ${(profile.equipment || []).join(', ') || 'bodyweight'}
- Available Days: ${(profile.availableDays || []).join(', ')}
- Max Session Duration: ${profile.sessionDurationMin} min
- Baseline Recovery: ${profile.baselineRecovery}/10
- Mobility Focus: ${(profile.mobilityFocus || []).join(', ') || 'general'}
- Injuries/Limitations: ${profile.injuriesOrLimitations || 'none'}
- User Notes for Next Week: ${notes || 'none'}

Deterministic Metrics from Recent Logs:
${JSON.stringify(metrics, null, 2)}

Recent Logs:
${JSON.stringify(compactLogs, null, 2)}

Previous Plan Title: ${previousPlan?.title || 'None'}
Previous Plan Sessions Summary:
${JSON.stringify(
  (previousPlan?.sessions || []).map((s) => ({
    day: s.day,
    title: s.title,
    focus: s.focus,
    status: s.status,
    intensity: s.intensity,
    exercises: s.exercises.map((e) => `${e.name} (${e.sets}x${e.reps})`),
  })),
  null,
  2
)}

Progression rules:
- If completionRate >= 80% and avgRpe <= 8 and avgEnergy >= 6: apply gentle progressive overload (slight rep/set or intensity increase).
- If completionRate < 60% or avgEnergy <= 5 or avgSleep <= 5: reduce volume/friction and prioritize adherence and recovery.
- Record concrete changes from last week in adaptationNotes.`;

  const raw = await callGeminiJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    prompt,
    responseSchema: workoutPlanResponseSchema,
  });

  const validated = parsedPlanValidator.safeParse(raw);
  if (!validated.success) {
    throw new ApiError(
      502,
      'Gemini AI next-week plan did not match expected schema.',
      validated.error.issues
    );
  }
  return validated.data;
}

export async function synthesizeInsights({
  metrics,
  logs,
  activePlan,
  profile,
  periodDays,
  language,
}) {
  const lang = language || profile.language || 'ka';
  const compactLogs = logs.slice(0, 30).map((log) => ({
    date: new Date(log.date).toISOString().slice(0, 10),
    title: log.sessionTitle,
    status: log.completionStatus,
    rpe: log.perceivedEffort,
    energy: log.energyLevel,
    sleep: log.sleepScore,
    skippedReason: log.skippedReason,
    notes: log.notes,
  }));

  const prompt = `Synthesize this user's last ${periodDays} days of training into clear, motivating, actionable coaching insights (no noisy jargon or guilt).
${languageInstruction(lang)}

User Goal: ${profile.goal}
Training Environment: ${profile.environment}
Active Plan: ${activePlan ? activePlan.title : 'None'}

Computed Metrics:
${JSON.stringify(metrics, null, 2)}

Recent Workout Logs:
${JSON.stringify(compactLogs, null, 2)}

Provide:
- headline: crisp 1-sentence takeaway
- summary: concise synthesis connecting consistency, effort (RPE), energy, and sleep
- wins: 2-4 specific positive patterns
- watchouts: 1-3 realistic fatigue/schedule friction patterns
- recommendations: 2-4 concrete adjustments
- nextWeekStrategy: clear 1-2 sentence strategy for next week`;

  const raw = await callGeminiJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    prompt,
    responseSchema: insightResponseSchema,
  });

  const validated = parsedInsightValidator.safeParse(raw);
  if (!validated.success) {
    throw new ApiError(
      502,
      'Gemini AI insights output did not match expected schema.',
      validated.error.issues
    );
  }
  return validated.data;
}
