import { Router } from 'express';
import {
  aiGeneratePlan,
  aiRecalculatePlan,
  aiNextWeekPlan,
  aiGenerateInsights,
  listInsights,
} from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import {
  generatePlanSchema,
  recalculatePlanSchema,
  nextWeekSchema,
  insightSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.post('/generate-plan', aiLimiter, validate(generatePlanSchema), aiGeneratePlan);
router.post('/recalculate-plan', aiLimiter, validate(recalculatePlanSchema), aiRecalculatePlan);
router.post('/next-week', aiLimiter, validate(nextWeekSchema), aiNextWeekPlan);
router.post('/insights', aiLimiter, validate(insightSchema), aiGenerateInsights);
router.get('/insights', listInsights);

export default router;
