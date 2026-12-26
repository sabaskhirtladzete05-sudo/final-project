import mongoose from 'mongoose';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ensureValidId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}: ${id}`);
  }
};

export const listPlans = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };
  if (status && ['active', 'completed', 'archived'].includes(status)) {
    filter.status = status;
  }

  const [plans, total] = await Promise.all([
    WorkoutPlan.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    WorkoutPlan.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      plans,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const getActivePlan = asyncHandler(async (req, res) => {
  const plan = await WorkoutPlan.findOne({ user: req.user._id, status: 'active' }).sort({
    createdAt: -1,
  });

  res.json({
    success: true,
    data: {
      plan: plan || null,
    },
  });
});

export const getPlanById = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'plan ID');

  const plan = await WorkoutPlan.findOne({ _id: req.params.id, user: req.user._id });
  if (!plan) {
    throw new ApiError(404, 'Workout plan not found.');
  }

  res.json({
    success: true,
    data: { plan },
  });
});

export const createPlan = asyncHandler(async (req, res) => {
  const payload = req.body;

  if (payload.status === 'active') {
    await WorkoutPlan.updateMany(
      { user: req.user._id, status: 'active' },
      { $set: { status: 'archived' } }
    );
  }

  const plan = await WorkoutPlan.create({
    ...payload,
    user: req.user._id,
    source: 'manual',
    goalSnapshot: payload.goalSnapshot || req.user.profile.goal,
    environmentSnapshot: payload.environmentSnapshot || req.user.profile.environment,
  });

  res.status(201).json({
    success: true,
    message: 'Workout plan created.',
    data: { plan },
  });
});

export const updatePlan = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'plan ID');

  const existing = await WorkoutPlan.findOne({ _id: req.params.id, user: req.user._id });
  if (!existing) {
    throw new ApiError(404, 'Workout plan not found.');
  }

  if (req.body.status === 'active' && existing.status !== 'active') {
    await WorkoutPlan.updateMany(
      { user: req.user._id, status: 'active', _id: { $ne: existing._id } },
      { $set: { status: 'archived' } }
    );
  }

  const updatable = [
    'title',
    'weekStartDate',
    'status',
    'summary',
    'loadCeiling',
    'adaptationNotes',
    'sessions',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      existing[field] = req.body[field];
    }
  }

  await existing.save();

  res.json({
    success: true,
    message: 'Workout plan updated.',
    data: { plan: existing },
  });
});

export const updateSession = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'plan ID');
  ensureValidId(req.params.sessionId, 'session ID');

  const plan = await WorkoutPlan.findOne({ _id: req.params.id, user: req.user._id });
  if (!plan) {
    throw new ApiError(404, 'Workout plan not found.');
  }

  const session = plan.sessions.id(req.params.sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found inside workout plan.');
  }

  const updatable = [
    'status',
    'title',
    'estimatedMinutes',
    'intensity',
    'rpeCeiling',
    'mobilityNotes',
    'exercises',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      session[field] = req.body[field];
    }
  }

  await plan.save();

  res.json({
    success: true,
    message: 'Session updated.',
    data: { plan, session },
  });
});

export const deletePlan = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id, 'plan ID');

  const deleted = await WorkoutPlan.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new ApiError(404, 'Workout plan not found.');
  }

  res.json({
    success: true,
    message: 'Workout plan deleted.',
    data: { id: deleted._id },
  });
});
