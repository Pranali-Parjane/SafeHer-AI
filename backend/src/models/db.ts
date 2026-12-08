import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type UserRole = 'passenger' | 'authority';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  passwordHash: string;
  profilePhoto?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITrustedContact {
  _id: string;
  userId: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

export interface ITrip {
  _id: string;
  userId: string;
  source: { name: string; lat: number; lng: number };
  destination: { name: string; lat: number; lng: number };
  transportType: string;
  expectedRoute: Array<{ lat: number; lng: number }>;
  expectedDuration: number; // in mins
  startTime: Date;
  estimatedArrival: Date;
  status: 'active' | 'completed' | 'alert' | 'cancelled';
  currentRiskScore: number;
  currentRiskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  createdAt: Date;
  updatedAt?: Date;
}

export interface ILocationUpdate {
  _id: string;
  tripId: string;
  userId: string;
  latitude: number;
  longitude: number;
  speed: number;
  direction: number;
  timestamp: Date;
}

export interface IAnomalyEvent {
  _id: string;
  tripId: string;
  userId: string;
  riskScore: number;
  anomaly: boolean;
  reason: string;
  features: {
    distance_from_route_m: number;
    speed_kmh: number;
    stop_duration_min: number;
    direction_change_deg: number;
    journey_delay_min: number;
    distance_to_destination_km: number;
  };
  latitude: number;
  longitude: number;
  timestamp: Date;
  status: 'new' | 'user_notified' | 'escalated' | 'dismissed';
}

export interface ISOSEvent {
  _id: string;
  userId: string;
  tripId?: string;
  latitude: number;
  longitude: number;
  activationMethod: 'discreet_button' | 'shake' | 'voice' | 'geofence_auto';
  status: 'ACTIVE' | 'RESOLVED';
  createdAt: Date;
  resolvedAt?: Date;
}

export interface IIncident {
  _id: string;
  emergencyId?: string;
  userId: string;
  userName?: string;
  userPhone?: string;
  vehicleId?: string;
  tripId?: string;
  type: string;
  riskLevel?: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  riskScore?: number;
  description: string;
  location: { lat: number; lng: number; address?: string };
  initialLocation?: { lat: number; lng: number };
  safeLocation?: { name: string; category: string; lat: number; lng: number; address: string };
  evidence?: { photoUrl?: string; audioUrl?: string };
  status: 'Detected' | 'Confirmation Requested' | 'Escalated' | 'Assistance Sent' | 'Resolved';
  createdAt: Date;
  resolvedAt?: Date;
  durationMinutes?: number;
  safetyEvents?: Array<{ time: string; event: string }>;
  mlFeatures?: {
    distance_from_route_m: number;
    speed_kmh: number;
    stop_duration_min: number;
    direction_change_deg: number;
    journey_delay_min: number;
    distance_to_destination_km: number;
  };
  isolationForestStatus?: 'NORMAL' | 'ANOMALY';
}

export interface IEmergencySession {
  _id?: string;
  emergencyId: string;
  userId: string;
  userName?: string;
  userPhone?: string;
  triggerType: 'MANUAL_SOS' | 'ANOMALY_DETECTION' | 'ROUTE_DEVIATION' | 'OTHER';
  emergencyStatus: 'NORMAL' | 'EMERGENCY_DETECTED' | 'ALERTING' | 'LIVE_LOCATION_ACTIVE' | 'SAFE_LOCATION_SELECTED' | 'RESOLVED';
  startedAt: Date;
  resolvedAt?: Date;

  currentLocation: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    timestamp: Date;
  };

  safeLocation: {
    placeId?: string;
    name: string;
    address: string;
    category: 'Police Station' | 'Hospital' | 'Fire Station' | 'Emergency Services' | 'Other Verified Safe Location';
    latitude: number;
    longitude: number;
    phone?: string;
  };

  routeDistanceMeters: number;
  routeDistanceKm: number;
  estimatedDurationSeconds: number;
  estimatedDurationMinutes: number;
  routeCoordinates?: [number, number][];

  liveLocationEnabled: boolean;
  lastLocationUpdate: Date;
}

// Mongoose Document Interfaces
export interface IUserDoc extends Omit<IUser, '_id'>, Document {
  _id: Types.ObjectId;
}

export interface ITrustedContactDoc extends Omit<ITrustedContact, '_id' | 'userId'>, Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
}

export interface ITripDoc extends Omit<ITrip, '_id' | 'userId'>, Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
}

export interface ILocationUpdateDoc extends Omit<ILocationUpdate, '_id' | 'tripId' | 'userId'>, Document {
  _id: Types.ObjectId;
  tripId: Types.ObjectId;
  userId: Types.ObjectId;
}

export interface IAnomalyEventDoc extends Omit<IAnomalyEvent, '_id' | 'tripId' | 'userId'>, Document {
  _id: Types.ObjectId;
  tripId: Types.ObjectId;
  userId: Types.ObjectId;
}

export interface ISOSEventDoc extends Omit<ISOSEvent, '_id' | 'userId' | 'tripId'>, Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  tripId?: Types.ObjectId;
}

export interface IIncidentDoc extends Omit<IIncident, '_id' | 'userId' | 'tripId'>, Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  tripId?: Types.ObjectId;
}

export interface IEmergencySessionDoc extends Omit<IEmergencySession, '_id' | 'userId'>, Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
}

const UserSchema = new Schema<IUserDoc>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '', trim: true },
    role: { type: String, enum: ['passenger', 'authority'], default: 'passenger', required: true },
    passwordHash: { type: String, required: true, select: false },
    profilePhoto: { type: String }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, any>) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      }
    }
  }
);

const TrustedContactSchema = new Schema<ITrustedContactDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    relationship: { type: String, default: 'Friend', trim: true },
    isPrimary: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const TripPointSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  { _id: false }
);

const NamedPointSchema = new Schema(
  {
    name: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  { _id: false }
);

const TripSchema = new Schema<ITripDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    source: { type: NamedPointSchema, required: true },
    destination: { type: NamedPointSchema, required: true },
    transportType: { type: String, default: 'Bus' },
    expectedRoute: { type: [TripPointSchema], default: [] },
    expectedDuration: { type: Number, default: 30 },
    startTime: { type: Date, default: Date.now },
    estimatedArrival: { type: Date, required: true },
    status: { type: String, enum: ['active', 'completed', 'alert', 'cancelled'], default: 'active', index: true },
    currentRiskScore: { type: Number, default: 10 },
    currentRiskLevel: { type: String, enum: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'], default: 'LOW' }
  },
  { timestamps: true }
);

const LocationUpdateSchema = new Schema<ILocationUpdateDoc>({
  tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  speed: { type: Number, default: 0 },
  direction: { type: Number, default: 0 },
  timestamp: { type: Date, default: Date.now, index: true }
});

LocationUpdateSchema.index({ tripId: 1, timestamp: -1 });

const MLFeaturesSchema = new Schema(
  {
    distance_from_route_m: { type: Number, required: true },
    speed_kmh: { type: Number, required: true },
    stop_duration_min: { type: Number, required: true },
    direction_change_deg: { type: Number, required: true },
    journey_delay_min: { type: Number, required: true },
    distance_to_destination_km: { type: Number, required: true }
  },
  { _id: false }
);

const AnomalyEventSchema = new Schema<IAnomalyEventDoc>({
  tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  riskScore: { type: Number, required: true },
  anomaly: { type: Boolean, required: true },
  reason: { type: String, required: true },
  features: { type: MLFeaturesSchema, required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now, index: true },
  status: { type: String, enum: ['new', 'user_notified', 'escalated', 'dismissed'], default: 'user_notified' }
});

AnomalyEventSchema.index({ tripId: 1, timestamp: -1 });

const SOSEventSchema = new Schema<ISOSEventDoc>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: false },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  activationMethod: {
    type: String,
    enum: ['discreet_button', 'shake', 'voice', 'geofence_auto'],
    default: 'discreet_button'
  },
  status: { type: String, enum: ['ACTIVE', 'RESOLVED'], default: 'ACTIVE', index: true },
  createdAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date }
});

const IncidentSchema = new Schema<IIncidentDoc>({
  emergencyId: { type: String, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  userName: { type: String },
  userPhone: { type: String },
  vehicleId: { type: String },
  tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: false },
  type: { type: String, required: true },
  riskLevel: { type: String, enum: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'] },
  riskScore: { type: Number },
  description: { type: String, required: true },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String }
  },
  initialLocation: {
    lat: { type: Number },
    lng: { type: Number }
  },
  safeLocation: {
    name: { type: String },
    category: { type: String },
    lat: { type: Number },
    lng: { type: Number },
    address: { type: String }
  },
  evidence: {
    photoUrl: { type: String },
    audioUrl: { type: String }
  },
  status: {
    type: String,
    enum: ['Detected', 'Confirmation Requested', 'Escalated', 'Assistance Sent', 'Resolved'],
    default: 'Detected',
    index: true
  },
  createdAt: { type: Date, default: Date.now, index: true },
  resolvedAt: { type: Date },
  durationMinutes: { type: Number },
  safetyEvents: [
    {
      _id: false,
      time: { type: String, required: true },
      event: { type: String, required: true }
    }
  ],
  mlFeatures: { type: MLFeaturesSchema, required: false },
  isolationForestStatus: { type: String, enum: ['NORMAL', 'ANOMALY'] }
});

const EmergencySessionSchema = new Schema<IEmergencySessionDoc>({
  emergencyId: { type: String, required: true, unique: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  userName: { type: String },
  userPhone: { type: String },
  triggerType: {
    type: String,
    enum: ['MANUAL_SOS', 'ANOMALY_DETECTION', 'ROUTE_DEVIATION', 'OTHER'],
    default: 'MANUAL_SOS'
  },
  emergencyStatus: {
    type: String,
    enum: ['NORMAL', 'EMERGENCY_DETECTED', 'ALERTING', 'LIVE_LOCATION_ACTIVE', 'SAFE_LOCATION_SELECTED', 'RESOLVED'],
    default: 'LIVE_LOCATION_ACTIVE',
    index: true
  },
  startedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date },
  currentLocation: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracy: { type: Number },
    speed: { type: Number },
    timestamp: { type: Date, default: Date.now }
  },
  safeLocation: {
    placeId: { type: String },
    name: { type: String, required: true },
    address: { type: String, required: true },
    category: {
      type: String,
      enum: ['Police Station', 'Hospital', 'Fire Station', 'Emergency Services', 'Other Verified Safe Location'],
      required: true
    },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    phone: { type: String }
  },
  routeDistanceMeters: { type: Number, required: true },
  routeDistanceKm: { type: Number, required: true },
  estimatedDurationSeconds: { type: Number, required: true },
  estimatedDurationMinutes: { type: Number, required: true },
  routeCoordinates: { type: [[Number]], default: [] },
  liveLocationEnabled: { type: Boolean, default: true, index: true },
  lastLocationUpdate: { type: Date, default: Date.now }
});

export const UserModel: Model<IUserDoc> =
  mongoose.models.User || mongoose.model<IUserDoc>('User', UserSchema);

export const TrustedContactModel: Model<ITrustedContactDoc> =
  mongoose.models.TrustedContact || mongoose.model<ITrustedContactDoc>('TrustedContact', TrustedContactSchema);

export const TripModel: Model<ITripDoc> =
  mongoose.models.Trip || mongoose.model<ITripDoc>('Trip', TripSchema);

export const LocationUpdateModel: Model<ILocationUpdateDoc> =
  mongoose.models.LocationUpdate || mongoose.model<ILocationUpdateDoc>('LocationUpdate', LocationUpdateSchema);

export const AnomalyEventModel: Model<IAnomalyEventDoc> =
  mongoose.models.AnomalyEvent || mongoose.model<IAnomalyEventDoc>('AnomalyEvent', AnomalyEventSchema);

export const SOSEventModel: Model<ISOSEventDoc> =
  mongoose.models.SOSEvent || mongoose.model<ISOSEventDoc>('SOSEvent', SOSEventSchema);

export const IncidentModel: Model<IIncidentDoc> =
  mongoose.models.Incident || mongoose.model<IIncidentDoc>('Incident', IncidentSchema);

export const EmergencySessionModel: Model<IEmergencySessionDoc> =
  mongoose.models.EmergencySession || mongoose.model<IEmergencySessionDoc>('EmergencySession', EmergencySessionSchema);

function redactMongoCredentials(text: string): string {
  return text.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://<redacted>@');
}

export const connectDatabase = async (mongoUri: string): Promise<void> => {
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is required to start SafeHer AI backend.');
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('MongoDB connected successfully via Mongoose.');
  } catch (err: any) {
    const safeMessage = redactMongoCredentials(err?.message || 'Unable to connect to MongoDB.');
    throw new Error(`MongoDB connection failed: ${safeMessage}`);
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('MongoDB connection closed cleanly.');
  }
};
