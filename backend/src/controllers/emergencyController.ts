import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import {
  searchNearbySafeLocations,
  startEmergencySession,
  updateEmergencyLocation,
  resolveEmergencySession
} from '../services/emergencyService';
import { EmergencySessionModel, UserModel } from '../models/db';

/**
 * GET /api/emergency/nearby-safe-locations
 * Searches nearby verified safe locations (Police Stations, Hospitals, Fire Stations)
 */
export async function getNearbySafeLocations(req: Request, res: Response) {
  try {
    if (!req.query.lat || !req.query.lng) {
      return res.status(400).json({ error: 'Latitude (lat) and longitude (lng) query parameters are required.' });
    }
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ error: 'Invalid lat or lng coordinates.' });
    }
    const radius = req.query.radius ? parseFloat(req.query.radius as string) : 5;
    const category = req.query.category ? (req.query.category as string) : undefined;

    const locations = await searchNearbySafeLocations(lat, lng, radius, category);
    res.json(locations);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to search nearby safe locations', details: error.message });
  }
}

/**
 * POST /api/emergency/start
 * Starts a new emergency session (EMG-2026-XXXX) and returns selected safe location & road route
 */
export async function handleStartEmergency(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const storedUser = await UserModel.findById(userId).lean();
    const userName = storedUser?.name || req.body.userName || 'Passenger';
    const userPhone = storedUser?.phone || req.body.userPhone || 'Not provided';
    const triggerType = req.body.triggerType || 'MANUAL_SOS';
    const currentLocation = req.body.currentLocation;
    if (!currentLocation || currentLocation.latitude === undefined || currentLocation.longitude === undefined) {
      return res.status(400).json({ error: 'currentLocation with latitude and longitude is required.' });
    }
    const preferredCategory = req.body.preferredCategory;

    const io = req.app.get('io');
    const session = await startEmergencySession(
      userId,
      userName,
      userPhone,
      triggerType,
      currentLocation,
      preferredCategory,
      io
    );

    res.status(201).json(session);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to start emergency session', details: error.message });
  }
}

/**
 * POST /api/emergency/location
 * Updates live location for an ongoing emergency session and recalculates road distance
 */
export async function handleUpdateEmergencyLocation(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const { emergencyId, latitude, longitude, accuracy, speed } = req.body;
    if (!emergencyId || latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: 'emergencyId, latitude, and longitude are required.' });
    }

    const existingSession = await EmergencySessionModel.findOne({ emergencyId }).lean();
    if (!existingSession) {
      return res.status(404).json({ error: 'Emergency session not found.' });
    }
    if (String(existingSession.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ error: 'Forbidden: you do not have access to this emergency session.' });
    }

    const io = req.app.get('io');
    const updatedSession = await updateEmergencyLocation(
      emergencyId,
      { latitude, longitude, accuracy, speed },
      io
    );

    if (!updatedSession) {
      return res.status(404).json({ error: 'Emergency session not found or resolved.' });
    }

    res.json(updatedSession);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update emergency location', details: error.message });
  }
}

/**
 * GET /api/emergency/:id
 * Fetches current state of an emergency session
 */
export async function getEmergencySession(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const emergencyId = req.params.id;
    const session = await EmergencySessionModel.findOne({ emergencyId }).lean();
    if (!session) {
      return res.status(404).json({ error: 'Emergency session not found' });
    }
    if (String(session.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ error: 'Forbidden: you do not have access to this emergency session.' });
    }
    res.json(session);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch emergency session', details: error.message });
  }
}

/**
 * GET /api/emergency/active/all
 * Returns all active emergency sessions for Authority Dashboard
 */
export async function getAllActiveEmergencies(req: AuthRequest, res: Response) {
  try {
    const activeSessions = await EmergencySessionModel.find({
      emergencyStatus: { $ne: 'RESOLVED' },
      liveLocationEnabled: true
    })
      .sort({ startedAt: -1 })
      .lean();
    res.json(activeSessions);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch active emergencies', details: error.message });
  }
}

/**
 * POST /api/emergency/resolve
 * Resolves an active emergency session and stops live tracking
 */
export async function handleResolveEmergency(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const { emergencyId, resolvedBy } = req.body;
    if (!emergencyId) {
      return res.status(400).json({ error: 'emergencyId is required' });
    }

    const existingSession = await EmergencySessionModel.findOne({ emergencyId }).lean();
    if (!existingSession) {
      return res.status(404).json({ error: 'Emergency session not found' });
    }
    if (String(existingSession.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ error: 'Forbidden: you do not have permission to resolve this emergency.' });
    }

    const io = req.app.get('io');
    const defaultResolver = req.user?.role === 'authority' ? 'Authority Admin' : 'User';
    const session = await resolveEmergencySession(emergencyId, resolvedBy || defaultResolver, io);

    if (!session) {
      return res.status(404).json({ error: 'Emergency session not found' });
    }

    res.json({ message: 'Emergency session resolved successfully', session });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to resolve emergency session', details: error.message });
  }
}
