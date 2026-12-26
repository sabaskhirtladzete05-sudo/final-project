import { Router } from 'express';
import {
  listLogs,
  getLogStats,
  getLogById,
  createLog,
  updateLog,
  deleteLog,
} from '../controllers/logController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createLogSchema, updateLogSchema } from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.get('/', listLogs);
router.get('/stats', getLogStats);
router.get('/:id', getLogById);
router.post('/', validate(createLogSchema), createLog);
router.put('/:id', validate(updateLogSchema), updateLog);
router.delete('/:id', deleteLog);

export default router;
