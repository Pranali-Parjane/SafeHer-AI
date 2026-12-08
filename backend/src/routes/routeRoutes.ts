import { Router } from 'express';
import { calculateRoute } from '../controllers/routeController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);
router.post('/', calculateRoute);

export default router;
