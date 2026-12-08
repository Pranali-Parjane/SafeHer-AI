import { Router } from 'express';
import {
  getNearbySafeLocations,
  handleStartEmergency,
  handleUpdateEmergencyLocation,
  getEmergencySession,
  getAllActiveEmergencies,
  handleResolveEmergency
} from '../controllers/emergencyController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);
router.get('/nearby-safe-locations', getNearbySafeLocations);
router.post('/start', handleStartEmergency);
router.post('/location', handleUpdateEmergencyLocation);
router.get('/active/all', requireRole('authority'), getAllActiveEmergencies);
router.get('/:id', getEmergencySession);
router.post('/resolve', handleResolveEmergency);

export default router;
