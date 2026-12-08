import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/authMiddleware';
import { IncidentModel } from '../models/db';

export async function getIncidents(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const incidents = await IncidentModel.find({ userId }).sort({ createdAt: -1 }).lean();
    res.json(incidents);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function getIncidentById(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    const incident = await IncidentModel.findById(id).lean();
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    if (String(incident.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this incident.' });
    }
    res.json(incident);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function updateIncidentStatus(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    const { status, evidence } = req.body;
    const incident = await IncidentModel.findById(id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    if (String(incident.userId) !== userId && req.user?.role !== 'authority') {
      return res.status(403).json({ message: 'Forbidden: you do not have access to update this incident.' });
    }

    if (status) incident.status = status;
    if (evidence) incident.evidence = { ...incident.evidence, ...evidence };

    await incident.save();
    res.json(incident);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}
