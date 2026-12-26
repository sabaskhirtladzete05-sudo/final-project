import { Router } from 'express';
import {
  listPlans,
  getActivePlan,
  getPlanById,
  createPlan,
  updatePlan,
  updateSession,
  deletePlan,
} from '../controllers/planController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createPlanSchema,
  updatePlanSchema,
  updateSessionSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.get('/', listPlans);
router.get('/active', getActivePlan);
router.get('/:id', getPlanById);
router.post('/', validate(createPlanSchema), createPlan);
router.put('/:id', validate(updatePlanSchema), updatePlan);
router.patch('/:id/sessions/:sessionId', validate(updateSessionSchema), updateSession);
router.delete('/:id', deletePlan);

export default router;
