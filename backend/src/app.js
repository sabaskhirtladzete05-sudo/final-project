import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { getDbStatus } from './config/db.js';
import { isGeminiConfigured } from './services/geminiService.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import planRoutes from './routes/planRoutes.js';
import logRoutes from './routes/logRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const app = express();

// Trust proxy for Render / reverse proxies (accurate rate limiting IPs)
app.set('trust proxy', 1);

// Security & HTTP middleware
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no origin (Postman, curl, mobile apps, health checks)
      if (!origin) return callback(null, true);
      if (env.clientOrigins.includes(origin) || env.clientOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

// Health check (public, unthrottled)
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'fitpulse-ai-backend',
    status: 'ok',
    environment: env.nodeEnv,
    database: getDbStatus(),
    aiConfigured: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

// Rate limit API routes
app.use('/api/v1', apiLimiter);

// API v1 Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/plans', planRoutes);
app.use('/api/v1/logs', logRoutes);
app.use('/api/v1/ai', aiRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
