import mongoose from 'mongoose';
import { WorkoutLog } from '../models/WorkoutLog.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeLogMetrics } from '../utils/metrics.js';

const ensureValidId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}: ${id}`);
  }
};

export const listLogs = asyncHandler(async (req, res) => {
  const { planId, status, from, to } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };

  if (planId) {
    ensureValidId(planId, 'planId');
    filter.plan = planId;
  }

  if (status && ['completed', 'partial', 'skipped'].includes(status)) {
    filter.completionStatus = status;
  }

  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }

  const [logs, total] = await Promise.all([
    WorkoutLog.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    WorkoutLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getLogStats = asyncHandler(async (req, res) => {
  const days = Math.min(180, Math.max(1, Number(req.query.days) || 30));
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - days);

  const logs = await WorkoutLog.find({
    user: req.user._id,
    date: { $gte: since },
  }).sort({ date: -1 });

  const metrics = computeLogMetrics(logs);

  res.json({
    success: true,
    data: {
      periodDays: days,
      metrics,
    },
  });
});

export const getLogById = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'log ID');

  const log = await WorkoutLog.findOne({ _id: req.params.id, user: req.user._id });
  if (!log) {
    throw new ApiError(404, 'Workout log not found.');
  }

  res.json({
    success: true,
    data: { log },
  });
});

export const createLog = asyncHandler(async (req, res) => {
  const payload = { ...req.body, user: req.user._id };

  // Sync status back to the matching WorkoutPlan session if provided
  let updatedSession = null;
  if (payload.plan) {
    const plan = await WorkoutPlan.findOne({ _id: payload.plan, user: req.user._id });
    if (!plan) {
      throw new ApiError(404, 'Referenced workout plan not found.');
    }

    if (payload.sessionId) {
      const session = plan.sessions.id(payload.sessionId);
      if (!session) {
        throw new ApiError(404, 'Referenced session not found in workout plan.');
      }
      session.status = payload.completionStatus;
      if (!payload.sessionTitle) {
        payload.sessionTitle = session.title;
      }
      if (payload.durationMinutes === undefined && payload.completionStatus === 'completed') {
        payload.durationMinutes = session.estimatedMinutes;
      }
      await plan.save();
      updatedSession = session;
    }
  }

  const log = await WorkoutLog.create(payload);

  res.status(201).json({
    success: true,
    message: log.needsRecalculation
      ? 'Workout logged. Adaptive recalculation is recommended.'
      : 'Workout logged successfully.',
    data: {
      log,
      recalculationRecommended: log.needsRecalculation,
      updatedSession,
    },
  });
});

export const updateLog = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'log ID');

  const log = await WorkoutLog.findOne({ _id: req.params.id, user: req.user._id });
  if (!log) {
    throw new ApiError(404, 'Workout log not found.');
  }

  const updatable = [
    'completionStatus',
    'perceivedEffort',
    'energyLevel',
    'sleepScore',
    'durationMinutes',
    'skippedReason',
    'notes',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      log[field] = req.body[field];
    }
  }

  await log.save();

  res.json({
    success: true,
    message: 'Workout log updated.',
    data: { log },
  });
});

export const deleteLog = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'log ID');

  const deleted = await WorkoutLog.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new ApiError(404, 'Workout log not found.');
  }

  res.json({
    success: true,
    message: 'Workout log deleted.',
    data: { id: deleted._id },
  });
});
