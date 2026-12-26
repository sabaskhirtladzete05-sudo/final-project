import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-unit-tests-123456';

const { default: app } = await import('../src/app.js');
const { computeLogMetrics } = await import('../src/utils/metrics.js');
const {
  registerSchema,
  createPlanSchema,
  createLogSchema,
  recalculatePlanSchema,
} = await import('../src/validators/schemas.js');

test('GET /api/health returns 200 and service metadata', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.service, 'fitpulse-ai-backend');
  assert.equal(res.body.status, 'ok');
  assert.equal(typeof res.body.aiConfigured, 'boolean');
});

test('Unknown route returns structured 404 JSON', async () => {
  const res = await request(app).get('/api/v1/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.match(res.body.message, /Route not found/);
});

test('Protected routes reject unauthenticated requests with 401', async () => {
  const endpoints = [
    ['get', '/api/v1/auth/me'],
    ['get', '/api/v1/profile'],
    ['get', '/api/v1/plans'],
    ['get', '/api/v1/plans/active'],
    ['post', '/api/v1/plans'],
    ['get', '/api/v1/logs'],
    ['post', '/api/v1/logs'],
    ['post', '/api/v1/ai/generate-plan'],
    ['post', '/api/v1/ai/recalculate-plan'],
    ['post', '/api/v1/ai/next-week'],
    ['post', '/api/v1/ai/insights'],
  ];

  for (const [method, path] of endpoints) {
    const res = await request(app)[method](path).send({});
    assert.equal(res.status, 401, `${method.toUpperCase()} ${path} should require auth`);
    assert.equal(res.body.success, false);
  }
});

test('Protected routes reject malformed JWT tokens with 401', async () => {
  const res = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', 'Bearer not-a-real-jwt');
  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
});

test('POST /api/v1/auth/register validates input and returns 400 details', async () => {
  const res = await request(app).post('/api/v1/auth/register').send({
    name: 'A',
    email: 'invalid-email',
    password: '123',
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, 'Validation failed');
  assert.ok(Array.isArray(res.body.details));
  assert.ok(res.body.details.length >= 3);
});

test('POST /api/v1/auth/login validates missing credentials with 400', async () => {
  const res = await request(app).post('/api/v1/auth/login').send({
    email: 'bad',
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('Zod schemas validate plan, log, and recalculation payloads properly', () => {
  assert.equal(
    registerSchema.safeParse({
      name: 'Nino',
      email: 'nino@example.com',
      password: 'Password123!',
      profile: {
        goal: 'strength',
        environment: 'home',
        equipment: ['dumbbells'],
        availableDays: ['mon', 'wed', 'fri'],
        sessionDurationMin: 35,
      },
    }).success,
    true
  );

  assert.equal(
    createPlanSchema.safeParse({
      title: 'Week 1 Adaptive Split',
      sessions: [
        {
          day: 'mon',
          title: 'Upper Body Push',
          estimatedMinutes: 35,
          exercises: [{ name: 'Push-ups', sets: 3, reps: '10-12' }],
        },
      ],
    }).success,
    true
  );

  // Completed log without perceivedEffort must fail
  assert.equal(
    createLogSchema.safeParse({
      completionStatus: 'completed',
      energyLevel: 7,
    }).success,
    false
  );

  // Skipped log without perceivedEffort is valid
  assert.equal(
    createLogSchema.safeParse({
      completionStatus: 'skipped',
      energyLevel: 3,
      sleepScore: 4,
      skippedReason: 'Exam week',
    }).success,
    true
  );

  assert.equal(
    recalculatePlanSchema.safeParse({
      triggerType: 'low_sleep',
      reason: 'Only slept 4 hours last night',
      sleepScore: 3,
      energyLevel: 4,
    }).success,
    true
  );
});

test('computeLogMetrics calculates completion rate, averages, minutes, and streak', () => {
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000);

  const metrics = computeLogMetrics([
    {
      date: today,
      completionStatus: 'completed',
      perceivedEffort: 8,
      energyLevel: 7,
      sleepScore: 8,
      durationMinutes: 35,
    },
    {
      date: yesterday,
      completionStatus: 'partial',
      perceivedEffort: 6,
      energyLevel: 5,
      sleepScore: 6,
      durationMinutes: 20,
    },
    {
      date: twoDaysAgo,
      completionStatus: 'skipped',
      perceivedEffort: null,
      energyLevel: 3,
      sleepScore: 4,
      durationMinutes: 0,
    },
  ]);

  assert.equal(metrics.totalLogs, 3);
  assert.equal(metrics.completedCount, 1);
  assert.equal(metrics.partialCount, 1);
  assert.equal(metrics.skippedCount, 1);
  assert.equal(metrics.completionRate, 50);
  assert.equal(metrics.avgRpe, 7);
  assert.equal(metrics.avgEnergy, 5);
  assert.equal(metrics.avgSleep, 6);
  assert.equal(metrics.totalMinutes, 55);
  assert.equal(metrics.streakDays, 2);
});
