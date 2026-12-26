const round = (val, decimals = 1) => {
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
};

const toDateKey = (date) => new Date(date).toISOString().slice(0, 10);

export function computeLogMetrics(logs = []) {
  const totalLogs = logs.length;
  if (totalLogs === 0) {
    return {
      totalLogs: 0,
      completedCount: 0,
      partialCount: 0,
      skippedCount: 0,
      completionRate: 0,
      avgRpe: null,
      avgEnergy: null,
      avgSleep: null,
      streakDays: 0,
      totalMinutes: 0,
    };
  }

  let completedCount = 0;
  let partialCount = 0;
  let skippedCount = 0;
  let rpeSum = 0;
  let rpeCount = 0;
  let energySum = 0;
  let energyCount = 0;
  let sleepSum = 0;
  let sleepCount = 0;
  let totalMinutes = 0;

  const activeDayKeys = new Set();

  for (const log of logs) {
    if (log.completionStatus === 'completed') {
      completedCount += 1;
      activeDayKeys.add(toDateKey(log.date));
    } else if (log.completionStatus === 'partial') {
      partialCount += 1;
      activeDayKeys.add(toDateKey(log.date));
    } else {
      skippedCount += 1;
    }

    if (typeof log.perceivedEffort === 'number') {
      rpeSum += log.perceivedEffort;
      rpeCount += 1;
    }
    if (typeof log.energyLevel === 'number') {
      energySum += log.energyLevel;
      energyCount += 1;
    }
    if (typeof log.sleepScore === 'number') {
      sleepSum += log.sleepScore;
      sleepCount += 1;
    }
    if (typeof log.durationMinutes === 'number') {
      totalMinutes += log.durationMinutes;
    }
  }

  // Compute current active day streak counting backward from most recent logged active day
  let streakDays = 0;
  const sortedDays = Array.from(activeDayKeys).sort().reverse();
  if (sortedDays.length > 0) {
    const todayKey = toDateKey(new Date());
    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayKey = toDateKey(yesterday);

    if (sortedDays[0] === todayKey || sortedDays[0] === yesterdayKey) {
      streakDays = 1;
      for (let i = 1; i < sortedDays.length; i += 1) {
        const prev = new Date(`${sortedDays[i - 1]}T00:00:00Z`);
        const curr = new Date(`${sortedDays[i]}T00:00:00Z`);
        const diffDays = Math.round((prev - curr) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          streakDays += 1;
        } else {
          break;
        }
      }
    }
  }

  // Partial sessions count as 0.5 toward consistency rate
  const completionRate = round(((completedCount + partialCount * 0.5) / totalLogs) * 100, 1);

  return {
    totalLogs,
    completedCount,
    partialCount,
    skippedCount,
    completionRate,
    avgRpe: rpeCount > 0 ? round(rpeSum / rpeCount, 1) : null,
    avgEnergy: energyCount > 0 ? round(energySum / energyCount, 1) : null,
    avgSleep: sleepCount > 0 ? round(sleepSum / sleepCount, 1) : null,
    streakDays,
    totalMinutes,
  };
}
