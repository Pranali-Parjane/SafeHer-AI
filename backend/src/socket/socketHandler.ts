import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getJwtSecret } from '../config';
import { AuthenticatedUserPayload } from '../middleware/authMiddleware';
import { TripModel, SOSEventModel } from '../models/db';

function extractSocketToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.startsWith('Bearer ') ? authToken.slice(7).trim() : authToken.trim();
  }
  const headerAuth = socket.handshake.headers?.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    return headerAuth.slice(7).trim();
  }
  return null;
}

export function setupSocketHandlers(io: SocketIOServer) {
  io.use((socket, next) => {
    const token = extractSocketToken(socket);
    if (!token) {
      return next(new Error('Authentication error: missing token.'));
    }

    try {
      const decoded = jwt.verify(token, getJwtSecret()) as Partial<AuthenticatedUserPayload>;
      if (!decoded || !decoded.userId || !decoded.role) {
        return next(new Error('Authentication error: invalid token payload.'));
      }
      socket.data.user = {
        userId: decoded.userId,
        email: decoded.email || '',
        role: decoded.role
      } satisfies AuthenticatedUserPayload;
      next();
    } catch {
      return next(new Error('Authentication error: invalid or expired token.'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const authUser = socket.data.user as AuthenticatedUserPayload | undefined;
    console.log(`[SOCKET] Authenticated client connected: ${socket.id} (${authUser?.role || 'unknown'})`);

    // Join journey monitoring room (only trip owner or authority)
    socket.on('join_trip', async (tripId: string) => {
      try {
        if (!authUser || !tripId || !mongoose.Types.ObjectId.isValid(tripId)) {
          socket.emit('auth_error', { message: 'Trip not found.' });
          return;
        }
        const trip = await TripModel.findById(tripId).lean();
        if (!trip) {
          socket.emit('auth_error', { message: 'Trip not found.' });
          return;
        }
        if (String(trip.userId) !== authUser.userId && authUser.role !== 'authority') {
          socket.emit('auth_error', { message: 'Forbidden: you do not have access to this trip room.' });
          return;
        }
        socket.join(`trip_${tripId}`);
        console.log(`[SOCKET] Client ${socket.id} joined trip room: trip_${tripId}`);
      } catch {
        socket.emit('auth_error', { message: 'Failed to join trip room.' });
      }
    });

    // Join authority dashboard room (authority role strictly required)
    socket.on('join_dashboard', () => {
      if (!authUser || authUser.role !== 'authority') {
        socket.emit('auth_error', { message: 'Forbidden: authority role required to join dashboard.' });
        console.warn(`[SOCKET] Unauthorized join_dashboard attempt by ${socket.id} (role=${authUser?.role})`);
        return;
      }
      socket.join('authority_dashboard');
      console.log(`[SOCKET] Authority dashboard connected: ${socket.id}`);
    });

    // Live location update from mobile client
    socket.on('location_update', async (data: {
      tripId: string;
      userId?: string;
      latitude: number;
      longitude: number;
      speed: number;
      direction: number;
      riskScore: number;
      riskLevel: string;
    }) => {
      try {
        if (!authUser || !data?.tripId || !mongoose.Types.ObjectId.isValid(data.tripId)) return;
        const trip = await TripModel.findById(data.tripId).lean();
        if (!trip || String(trip.userId) !== authUser.userId) {
          socket.emit('auth_error', { message: 'Forbidden: cannot emit updates for this trip.' });
          return;
        }
        const verifiedPayload = { ...data, userId: authUser.userId };
        io.to(`trip_${data.tripId}`).emit('location_changed', verifiedPayload);
        io.to('authority_dashboard').emit('live_location_update', verifiedPayload);
      } catch {
        socket.emit('auth_error', { message: 'Failed to process location update.' });
      }
    });

    // SOS Emergency Trigger
    socket.on('trigger_sos', async (sosData: {
      sosId: string;
      userId?: string;
      userName: string;
      tripId?: string;
      latitude: number;
      longitude: number;
      activationMethod: string;
      riskScore: number;
      timestamp: Date;
    }) => {
      try {
        if (!authUser) return;
        if (sosData.tripId) {
          if (!mongoose.Types.ObjectId.isValid(sosData.tripId)) {
            socket.emit('auth_error', { message: 'Invalid tripId for SOS.' });
            return;
          }
          const trip = await TripModel.findById(sosData.tripId).lean();
          if (!trip || String(trip.userId) !== authUser.userId) {
            socket.emit('auth_error', { message: 'Forbidden: invalid trip ownership for SOS.' });
            return;
          }
        }
        const verifiedSos = { ...sosData, userId: authUser.userId };
        console.log(`[SOCKET] !!! SOS TRIGGERED !!! User: ${verifiedSos.userId} Method: ${verifiedSos.activationMethod}`);

        io.to('authority_dashboard').emit('emergency_alert', verifiedSos);
        if (verifiedSos.tripId) {
          io.to(`trip_${verifiedSos.tripId}`).emit('sos_status_changed', { status: 'ACTIVE', ...verifiedSos });
        }
      } catch {
        socket.emit('auth_error', { message: 'Failed to process SOS event.' });
      }
    });

    // SOS Resolution
    socket.on('resolve_sos', async (data: { sosId: string; tripId?: string; resolvedBy: string }) => {
      try {
        if (!authUser) return;
        if (data.tripId) {
          if (!mongoose.Types.ObjectId.isValid(data.tripId)) {
            socket.emit('auth_error', { message: 'Invalid tripId.' });
            return;
          }
          const trip = await TripModel.findById(data.tripId).lean();
          if (!trip || (String(trip.userId) !== authUser.userId && authUser.role !== 'authority')) {
            socket.emit('auth_error', { message: 'Forbidden: cannot resolve SOS for this trip.' });
            return;
          }
        } else if (authUser.role !== 'authority') {
          if (!data.sosId || !mongoose.Types.ObjectId.isValid(data.sosId)) {
            socket.emit('auth_error', { message: 'Forbidden: cannot resolve this SOS event.' });
            return;
          }
          const sos = await SOSEventModel.findById(data.sosId).lean();
          if (!sos || String(sos.userId) !== authUser.userId) {
            socket.emit('auth_error', { message: 'Forbidden: cannot resolve this SOS event.' });
            return;
          }
        }

        io.to('authority_dashboard').emit('emergency_resolved', data);
        if (data.tripId) {
          io.to(`trip_${data.tripId}`).emit('sos_status_changed', { status: 'RESOLVED', ...data });
        }
      } catch {
        socket.emit('auth_error', { message: 'Failed to resolve SOS event.' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[SOCKET] Client disconnected: ${socket.id}`);
    });
  });
}
