import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/authMiddleware';
import {
  TripModel,
  LocationUpdateModel,
  AnomalyEventModel,
  SOSEventModel,
  EmergencySessionModel,
  UserModel
} from '../models/db';
import { calculateDistanceFromRouteMeters, getHaversineDistanceMeters } from '../services/geofenceService';
import { predictJourneyAnomaly, MLPredictionRequest } from '../services/mlService';
import { evaluateJourneyRisk } from '../services/riskEngineService';

export async function createTrip(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { source, destination, transportType, expectedRoute, expectedDuration } = req.body;

    if (!source || !destination || source.lat === undefined || source.lng === undefined || destination.lat === undefined || destination.lng === undefined) {
      return res.status(400).json({ message: 'Source and destination with valid lat/lng coordinates are required' });
    }

    const defaultRoute = expectedRoute && expectedRoute.length > 0 ? expectedRoute : [
      { lat: source.lat, lng: source.lng },
      { lat: (source.lat + destination.lat) / 2, lng: (source.lng + destination.lng) / 2 },
      { lat: destination.lat, lng: destination.lng }
    ];

    const durationMins = expectedDuration || 30;
    const newTrip = await TripModel.create({
      userId,
      source,
      destination,
      transportType: transportType || 'Bus',
      expectedRoute: defaultRoute,
      expectedDuration: durationMins,
      startTime: new Date(),
      estimatedArrival: new Date(Date.now() + durationMins * 60000),
      status: 'active',
      currentRiskScore: 10,
      currentRiskLevel: 'LOW'
    });

    const io = req.app.get('io');
    if (io) {
      const user = await UserModel.findById(userId).lean();
      io.to('authority_dashboard').emit('journey:started', {
        ...newTrip.toObject(),
        _id: String(newTrip._id),
        userId: String(newTrip.userId),
        userName: user?.name || 'Passenger',
        userPhone: user?.phone || 'Not provided'
      });
    }

    res.status(201).json(newTrip);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function getTrips(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const trips = await TripModel.find({ userId }).sort({ createdAt: -1 }).lean();
    res.json(trips);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function getTripById(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Trip not found' });
    }
    const trip = await TripModel.findById(id).lean();
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(trip.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this trip.' });
    }
    res.json(trip);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function recordLocationUpdate(req: AuthRequest, res: Response) {
  try {
    const { id: tripId } = req.params;
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    if (!mongoose.Types.ObjectId.isValid(tripId)) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const trip = await TripModel.findById(tripId);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(trip.userId) !== userId) {
      return res.status(403).json({ message: 'Forbidden: you do not own this trip.' });
    }
    if (trip.status === 'completed' || trip.status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot record location updates for an already completed journey.' });
    }

    const { latitude, longitude, speed, direction, stopDurationMin, journeyDelayMin } = req.body;
    const currentPos = { lat: latitude, lng: longitude };

    // 1. Calculate Distance from expected corridor in meters (0.5km geofence rule)
    const distFromRouteMeters = calculateDistanceFromRouteMeters(currentPos, trip.expectedRoute);

    // 2. Calculate Distance to final destination in km
    const distToDestMeters = getHaversineDistanceMeters(currentPos, trip.destination);
    const distToDestKm = Number((distToDestMeters / 1000).toFixed(2));

    // 3. Assemble the exact 6 features
    const mlFeatures: MLPredictionRequest = {
      distance_from_route_m: distFromRouteMeters,
      speed_kmh: speed ?? 25.0,
      stop_duration_min: stopDurationMin ?? 0.0,
      direction_change_deg: direction ?? 0.0,
      journey_delay_min: journeyDelayMin ?? 0.0,
      distance_to_destination_km: distToDestKm
    };

    // 4. Call ML Service (Isolation Forest)
    const mlPrediction = await predictJourneyAnomaly(mlFeatures);

    // 5. Evaluate Risk Engine (Staged response)
    const activeSOSDoc = await SOSEventModel.exists({ userId, status: 'ACTIVE' });
    const activeEmgDoc = await EmergencySessionModel.exists({
      userId,
      emergencyStatus: { $ne: 'RESOLVED' },
      liveLocationEnabled: true
    });
    const activeSOS = Boolean(activeSOSDoc || activeEmgDoc);
    const riskResult = evaluateJourneyRisk(trip, mlPrediction, activeSOS);

    // Update trip risk status in MongoDB
    trip.currentRiskScore = riskResult.riskScore;
    trip.currentRiskLevel = riskResult.riskLevel;
    if (riskResult.riskScore > 75) trip.status = 'alert';
    await trip.save();

    // Save location update in MongoDB
    const locUpdate = await LocationUpdateModel.create({
      tripId: trip._id,
      userId,
      latitude,
      longitude,
      speed: speed ?? 0,
      direction: direction ?? 0,
      timestamp: new Date()
    });

    // If anomalous or high risk, persist anomaly event in MongoDB
    if (mlPrediction.anomaly || riskResult.actionRequired) {
      await AnomalyEventModel.create({
        tripId: trip._id,
        userId,
        riskScore: riskResult.riskScore,
        anomaly: mlPrediction.anomaly,
        reason: riskResult.userMessage,
        features: mlFeatures,
        latitude,
        longitude,
        timestamp: new Date(),
        status: riskResult.riskScore > 80 ? 'escalated' : 'user_notified'
      });
    }

    // Emit Socket.IO real-time telemetry update to dashboard
    const io = req.app.get('io');
    if (io) {
      const updatePayload = {
        tripId,
        journeyId: tripId,
        userId,
        latitude,
        longitude,
        currentLocation: { lat: latitude, lng: longitude },
        speed: speed ?? 25.0,
        direction: direction ?? 0,
        riskScore: riskResult.riskScore,
        riskLevel: riskResult.riskLevel,
        distFromRouteMeters,
        distToDestKm,
        mlFeatures,
        isolationForestPrediction: mlPrediction.anomaly ? 'ANOMALY' : 'NORMAL',
        timestamp: new Date()
      };
      io.to(`trip_${tripId}`).emit('location_changed', updatePayload);
      io.to('authority_dashboard').emit('live_location_update', updatePayload);
      io.to('authority_dashboard').emit('location_update', updatePayload);
      io.to('authority_dashboard').emit('journey:location-update', updatePayload);
    }

    res.json({
      location: locUpdate,
      geofence: {
        distanceFromRouteMeters: distFromRouteMeters,
        corridorBreached: distFromRouteMeters > 500
      },
      mlPrediction,
      riskResult
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function endTrip(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id: tripId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(tripId)) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const trip = await TripModel.findById(tripId);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(trip.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ message: 'Forbidden: you do not have permission to end this trip.' });
    }

    trip.status = 'completed';
    trip.currentRiskScore = 0;
    trip.currentRiskLevel = 'LOW';
    await trip.save();

    const io = req.app.get('io');
    if (io) {
      io.to('authority_dashboard').emit('journey:ended', { tripId, journeyId: tripId });
    }

    res.json({ message: 'Journey completed successfully', trip });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}
