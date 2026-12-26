import app from './app.js';
import { env, validateRequiredEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { isGeminiConfigured } from './services/geminiService.js';

async function startServer() {
  validateRequiredEnv();
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(`[FitPulse AI] Backend listening on http://localhost:${env.port}`);
    console.log(`[FitPulse AI] Environment: ${env.nodeEnv}`);
    console.log(
      `[FitPulse AI] Gemini AI: ${isGeminiConfigured() ? `configured (${env.geminiModel})` : 'NOT configured (set GEMINI_API_KEY)'}`
    );
  });

  const shutdown = async (signal) => {
    console.log(`\n[FitPulse AI] ${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[FitPulse AI] Failed to start server:', err.message);
  process.exit(1);
});
