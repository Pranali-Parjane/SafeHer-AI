import { Router } from 'express';
import { getSafeLocations } from '../controllers/safeLocationController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);
router.get('/', getSafeLocations);

export default router;
