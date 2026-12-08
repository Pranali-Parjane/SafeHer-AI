import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors, { CorsOptions } from 'cors';
import { config, isOriginAllowed, validateBackendRuntimeConfig } from './config';
import { connectDatabase, disconnectDatabase } from './models/db';
import { setupSocketHandlers } from './socket/socketHandler';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './routes/authRoutes';
import contactRoutes from './routes/contactRoutes';
import tripRoutes from './routes/tripRoutes';
import sosRoutes from './routes/sosRoutes';
import incidentRoutes from './routes/incidentRoutes';
import safeLocationRoutes from './routes/safeLocationRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import anomalyRoutes from './routes/anomalyRoutes';
import routeRoutes from './routes/routeRoutes';
import emergencyRoutes from './routes/emergencyRoutes';

const app = express();
const server = http.createServer(app);

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      const err: any = new Error('Origin not allowed by SafeHer AI CORS policy.');
      err.status = 403;
      callback(err);
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true
};

// Initialize Socket.IO with the same CORS policy as HTTP REST endpoints
const io = new SocketIOServer(server, {
  cors: corsOptions
});

app.set('io', io);

// Middleware
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'SafeHer AI Backend Engine',
    timestamp: new Date()
  });
});

// Register REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/sos', sosRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/safe-locations', safeLocationRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/anomaly', anomalyRoutes);
app.use('/api/routes', routeRoutes);

// Global Error Handler
app.use(errorHandler);

// Setup Socket.IO Event Handlers
setupSocketHandlers(io);

// Start Server after connecting to MongoDB
const PORT = config.port;

async function startServer() {
  try {
    validateBackendRuntimeConfig();
    await connectDatabase(config.mongoUri);
    server.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(` SafeHer AI Backend Server Running (${config.nodeEnv})`);
      console.log(` Listening on port: ${PORT}`);
      console.log(` Health Check path: /health`);
      console.log(` Allowed CORS origins configured: ${config.allowedOrigins.length}`);
      console.log(` Real-Time Socket.IO Active`);
      console.log(`=======================================================`);
    });
  } catch (err: any) {
    console.error('[STARTUP ERROR] Backend failed configuration or database startup:', err?.message || 'Unknown error');
    process.exit(1);
  }
}

async function gracefulShutdown(signal: string) {
  console.log(`\n[SHUTDOWN] Received ${signal}. Closing server and MongoDB connection...`);
  io.close(() => {
    server.close(async () => {
      try {
        await disconnectDatabase();
        process.exit(0);
      } catch (err) {
        console.error('[SHUTDOWN ERROR]', err);
        process.exit(1);
      }
    });
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();

export default app;
