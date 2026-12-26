export const DAYS = [
  { key: 'mon', label: 'Mon', full: 'Monday' },
  { key: 'tue', label: 'Tue', full: 'Tuesday' },
  { key: 'wed', label: 'Wed', full: 'Wednesday' },
  { key: 'thu', label: 'Thu', full: 'Thursday' },
  { key: 'fri', label: 'Fri', full: 'Friday' },
  { key: 'sat', label: 'Sat', full: 'Saturday' },
  { key: 'sun', label: 'Sun', full: 'Sunday' },
];

export const GOALS = [
  { value: 'consistency', label: 'Consistency' },
  { value: 'strength', label: 'Strength' },
  { value: 'endurance', label: 'Endurance' },
  { value: 'weight_loss', label: 'Fat Loss' },
];

export const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export const ENVIRONMENTS = [
  { value: 'home', label: 'Home' },
  { value: 'gym', label: 'Gym' },
  { value: 'hybrid', label: 'Hybrid' },
];

export const EQUIPMENT_OPTIONS = [
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'dumbbells', label: 'Dumbbells' },
  { value: 'kettlebell', label: 'Kettlebell' },
  { value: 'resistance_bands', label: 'Resistance Bands' },
  { value: 'pull_up_bar', label: 'Pull-up Bar' },
  { value: 'bench', label: 'Bench' },
  { value: 'barbell', label: 'Barbell' },
  { value: 'cables', label: 'Cables' },
  { value: 'machines', label: 'Gym Machines' },
];

export const MOBILITY_OPTIONS = [
  'shoulders',
  'hips',
  'thoracic',
  'ankles',
  'lower_back',
  'hamstrings',
];

export const TRIGGER_TYPES = [
  { value: 'missed_workout', label: 'Missed Workout' },
  { value: 'low_sleep', label: 'Low Sleep Score' },
  { value: 'low_energy', label: 'Low Energy / Fatigue' },
  { value: 'schedule_change', label: 'Schedule Changed' },
  { value: 'manual_adjustment', label: 'Manual Adjustment' },
];

export const dayLabel = (key) => DAYS.find((d) => d.key === key)?.full || key?.toUpperCase() || '';
export const dayShort = (key) => DAYS.find((d) => d.key === key)?.label || key?.toUpperCase() || '';

export const statusTagClass = (status) => {
  switch (status) {
    case 'completed':
    case 'active':
      return 'tag-success';
    case 'partial':
    case 'rescheduled':
      return 'tag-warning';
    case 'skipped':
      return 'tag-danger';
    case 'ai_generated':
    case 'ai_recalculated':
    case 'ai_next_week':
      return 'tag-violet';
    default:
      return '';
  }
};

export const formatDateShort = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const humanizeLabel = (value) =>
  String(value || '')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());
