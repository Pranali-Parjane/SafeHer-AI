import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/authMiddleware';
import { SOSEventModel, TripModel, IncidentModel } from '../models/db';
import { sendEmergencyAlertToContacts } from '../services/notificationService';

export async function triggerSOS(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { tripId, latitude, longitude, activationMethod } = req.body;

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ message: 'Valid GPS latitude and longitude are required to trigger SOS.' });
    }

    let validTrip = null;
    if (tripId) {
      if (!mongoose.Types.ObjectId.isValid(tripId)) {
        return res.status(404).json({ message: 'Trip not found' });
      }
      validTrip = await TripModel.findById(tripId);
      if (!validTrip) {
        return res.status(404).json({ message: 'Trip not found' });
      }
      if (String(validTrip.userId) !== userId) {
        return res.status(403).json({ message: 'Forbidden: you do not own this trip.' });
      }
    }

    const newSOSEvent = await SOSEventModel.create({
      userId,
      tripId: validTrip ? validTrip._id : undefined,
      latitude,
      longitude,
      activationMethod: activationMethod || 'discreet_button',
      status: 'ACTIVE'
    });

    if (validTrip) {
      validTrip.status = 'alert';
      validTrip.currentRiskScore = 100;
      validTrip.currentRiskLevel = 'CRITICAL';
      await validTrip.save();
    }

    const newIncident = await IncidentModel.create({
      userId,
      tripId: validTrip ? validTrip._id : undefined,
      type: 'SOS Emergency Alert',
      description: `Discreet SOS triggered via ${activationMethod || 'discreet_button'}. Live location tracking initiated.`,
      location: { lat: latitude, lng: longitude },
      status: 'Escalated'
    });

    const notifyResult = await sendEmergencyAlertToContacts(userId, {
      lat: latitude,
      lng: longitude,
      activationMethod: activationMethod || 'Discreet Button',
      tripDestination: validTrip ? validTrip.destination.name : 'Unknown'
    });

    res.status(201).json({
      message: 'SOS Emergency Activated successfully',
      sosEvent: newSOSEvent,
      incident: newIncident,
      notification: notifyResult
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function getSOSById(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'SOS Event not found' });
    }

    const sosEvent = await SOSEventModel.findById(id).lean();
    if (!sosEvent) return res.status(404).json({ message: 'SOS Event not found' });
    if (String(sosEvent.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this SOS event.' });
    }
    res.json(sosEvent);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function resolveSOS(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'SOS Event not found' });
    }

    const sosEvent = await SOSEventModel.findById(id);
    if (!sosEvent) return res.status(404).json({ message: 'SOS Event not found' });
    if (String(sosEvent.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ message: 'Forbidden: you do not have permission to resolve this SOS event.' });
    }

    sosEvent.status = 'RESOLVED';
    sosEvent.resolvedAt = new Date();
    await sosEvent.save();

    if (sosEvent.tripId) {
      const trip = await TripModel.findById(sosEvent.tripId);
      if (trip) {
        trip.status = 'active';
        trip.currentRiskScore = 15;
        trip.currentRiskLevel = 'LOW';
        await trip.save();
      }
    }

    res.json({ message: 'SOS Emergency Resolved', sosEvent });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}
