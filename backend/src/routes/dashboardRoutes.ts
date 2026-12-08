import { Router } from 'express';
import {
  getDashboardOverview,
  getDashboardJourneys,
  getDashboardAlerts,
  getDashboardIncidents
} from '../controllers/dashboardController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken, requireRole('authority'));
router.get('/', getDashboardOverview);
router.get('/overview', getDashboardOverview);
router.get('/journeys', getDashboardJourneys);
router.get('/alerts', getDashboardAlerts);
router.get('/incidents', getDashboardIncidents);

export default router;
