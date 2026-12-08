import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import {
  TripModel,
  EmergencySessionModel,
  SOSEventModel,
  AnomalyEventModel,
  IncidentModel,
  UserModel,
  LocationUpdateModel
} from '../models/db';
import { getHaversineDistanceMeters } from '../services/geofenceService';

/**
 * GET /api/dashboard
 * Overview telemetry counts & summary
 */
export async function getDashboardOverview(req: AuthRequest, res: Response) {
  try {
    const [
      activeJourneys,
      activeEmergencySessions,
      activeSOSCount,
      highRiskEventsCount,
      resolvedIncidentsCount
    ] = await Promise.all([
      TripModel.find({ status: { $in: ['active', 'alert'] } }).sort({ createdAt: -1 }).lean(),
      EmergencySessionModel.find({
        emergencyStatus: { $ne: 'RESOLVED' },
        liveLocationEnabled: true
      })
        .sort({ startedAt: -1 })
        .lean(),
      SOSEventModel.countDocuments({ status: 'ACTIVE' }),
      AnomalyEventModel.countDocuments({ riskScore: { $gte: 60 } }),
      IncidentModel.countDocuments({ status: 'Resolved' })
    ]);

    const activeAlertsTotal = activeEmergencySessions.length || activeSOSCount;

    res.json({
      metrics: {
        activeJourneysCount: activeJourneys.length,
        activeAlertsCount: activeAlertsTotal,
        highRiskEventsCount,
        resolvedIncidentsCount
      },
      activeEmergencies: activeEmergencySessions,
      activeJourneys
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

/**
 * GET /api/dashboard/journeys
 * Returns all active journeys with passenger, vehicle, GPS, and ML telemetry
 */
export async function getDashboardJourneys(req: AuthRequest, res: Response) {
  try {
    const trips = await TripModel.find({ status: { $in: ['active', 'alert'] } })
      .sort({ createdAt: -1 })
      .lean();

    const activeJourneys = await Promise.all(
      trips.map(async (trip) => {
        const [user, latestLoc, latestAnomaly] = await Promise.all([
          UserModel.findById(trip.userId).lean(),
          LocationUpdateModel.findOne({ tripId: trip._id }).sort({ timestamp: -1 }).lean(),
          AnomalyEventModel.findOne({ tripId: trip._id }).sort({ timestamp: -1 }).lean()
        ]);

        const currentPos = latestLoc
          ? { lat: latestLoc.latitude, lng: latestLoc.longitude }
          : trip.source
          ? { lat: trip.source.lat, lng: trip.source.lng }
          : trip.expectedRoute[0];

        const destPos = trip.destination;
        const distMeters = currentPos && destPos ? getHaversineDistanceMeters(currentPos, destPos) : 0;
        const remainingDistanceKm = Number((distMeters / 1000).toFixed(1));
        const etaMinutes = remainingDistanceKm > 0 ? Math.max(1, Math.round((remainingDistanceKm / 35) * 60)) : 0;

        return {
          _id: String(trip._id),
          journeyId: String(trip._id),
          userId: String(trip.userId),
          userName: user ? user.name : 'Passenger',
          userPhone: user ? user.phone : 'Not provided',
          vehicleId: 'VEHICLE-A101',
          transportType: trip.transportType || 'Bus',
          source: trip.source,
          destination: trip.destination,
          currentLocation: currentPos,
          speedKmh: latestLoc ? latestLoc.speed : 0,
          remainingDistanceKm,
          etaMinutes,
          distFromRouteMeters: latestAnomaly ? latestAnomaly.features.distance_from_route_m : 0,
          routeStatus:
            latestAnomaly && latestAnomaly.features.distance_from_route_m > 500 ? 'OFF ROUTE' : 'ON ROUTE',
          safetyStatus: trip.currentRiskLevel || 'LOW',
          riskScore: trip.currentRiskScore ?? 0,
          lastUpdated: latestLoc ? latestLoc.timestamp : trip.createdAt,
          expectedRoute: trip.expectedRoute,
          mlFeatures: latestAnomaly ? latestAnomaly.features : null,
          isolationForestPrediction: latestAnomaly ? (latestAnomaly.anomaly ? 'ANOMALY' : 'NORMAL') : null
        };
      })
    );

    res.json(activeJourneys);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

/**
 * GET /api/dashboard/alerts
 * Returns active emergency alerts for dashboard feed
 */
export async function getDashboardAlerts(req: AuthRequest, res: Response) {
  try {
    const activeEmg = await EmergencySessionModel.find({
      emergencyStatus: { $ne: 'RESOLVED' },
      liveLocationEnabled: true
    })
      .sort({ startedAt: -1 })
      .lean();

    if (activeEmg.length > 0) {
      return res.json(activeEmg);
    }

    const sosEvents = await SOSEventModel.find({ status: 'ACTIVE' }).sort({ createdAt: -1 }).lean();
    const formattedAlerts = await Promise.all(
      sosEvents.map(async (s) => {
        const [user, trip] = await Promise.all([
          UserModel.findById(s.userId).lean(),
          s.tripId ? TripModel.findById(s.tripId).lean() : Promise.resolve(null)
        ]);
        return {
          emergencyId: String(s._id),
          userId: String(s.userId),
          userName: user ? user.name : 'Passenger',
          userPhone: user ? user.phone : 'Not provided',
          vehicleId: 'N/A',
          transportType: trip ? trip.transportType : 'Mobile SOS',
          currentLocation: { latitude: s.latitude, longitude: s.longitude, accuracy: 8 },
          riskScore: trip ? trip.currentRiskScore : 95,
          riskLevel: 'CRITICAL',
          triggerType: `Discreet SOS (${s.activationMethod})`,
          startedAt: s.createdAt,
          lastLocationUpdate: s.createdAt,
          emergencyStatus: s.status,
          liveLocationEnabled: true
        };
      })
    );

    res.json(formattedAlerts);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

/**
 * GET /api/dashboard/incidents
 * Returns historical resolved incidents for audit records module
 */
export async function getDashboardIncidents(req: AuthRequest, res: Response) {
  try {
    const incidents = await IncidentModel.find().sort({ createdAt: -1 }).lean();
    res.json(
      incidents.map((inc) => ({
        ...inc,
        _id: String(inc._id),
        userId: String(inc.userId),
        userName: inc.userName || 'Passenger',
        userPhone: inc.userPhone || 'Not provided',
        vehicleId: inc.vehicleId || 'N/A',
        status: inc.status || 'Resolved'
      }))
    );
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}
