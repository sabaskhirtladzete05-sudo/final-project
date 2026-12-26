import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const PROFILE_FIELDS = [
  'goal',
  'experienceLevel',
  'environment',
  'equipment',
  'availableDays',
  'sessionDurationMin',
  'baselineRecovery',
  'mobilityFocus',
  'injuriesOrLimitations',
  'language',
];

export const getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      name: req.user.name,
      email: req.user.email,
      profile: req.user.profile,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};

  if (req.body.name !== undefined) {
    updates.name = req.body.name;
  }

  for (const field of PROFILE_FIELDS) {
    if (req.body[field] !== undefined) {
      updates[`profile.${field}`] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: {
      user,
    },
  });
});
