import bcrypt from 'bcryptjs';
import { config } from '../config';
import {
  connectDatabase,
  disconnectDatabase,
  UserModel,
  TrustedContactModel,
  TripModel,
  IncidentModel
} from '../models/db';

export async function seedDatabase() {
  console.log('Seeding optional development test data into MongoDB...');
  await connectDatabase(config.mongoUri);

  const testEmail = process.env.SEED_TEST_EMAIL || 'test.passenger@example.invalid';
  let testUser = await UserModel.findOne({ email: testEmail });
  if (!testUser) {
    const seedPassword = process.env.SEED_TEST_PASSWORD;
    if (!seedPassword || seedPassword.length < 8) {
      throw new Error('SEED_TEST_PASSWORD (>= 8 chars) environment variable is required to run optional dev seed.');
    }
    const passwordHash = await bcrypt.hash(seedPassword, 10);
    testUser = await UserModel.create({
      name: 'Test Passenger',
      email: testEmail,
      phone: '+00 0000000000',
      role: 'passenger',
      passwordHash
    });
  }

  const existingContacts = await TrustedContactModel.countDocuments({ userId: testUser._id });
  if (existingContacts === 0) {
    await TrustedContactModel.create([
      {
        userId: testUser._id,
        name: 'Test Contact 1',
        phone: '+00 0000000001',
        relationship: 'Family',
        isPrimary: true
      },
      {
        userId: testUser._id,
        name: 'Test Contact 2',
        phone: '+00 0000000002',
        relationship: 'Friend',
        isPrimary: false
      }
    ]);
  }

  const existingTrips = await TripModel.countDocuments({ userId: testUser._id });
  if (existingTrips === 0) {
    const sampleTrip = await TripModel.create({
      userId: testUser._id,
      source: { name: 'Sample Transit Hub A', lat: 19.0760, lng: 72.8777 },
      destination: { name: 'Sample Transit Hub B', lat: 19.1136, lng: 72.8697 },
      transportType: 'Bus',
      expectedRoute: [
        { lat: 19.0760, lng: 72.8777 },
        { lat: 19.0950, lng: 72.8730 },
        { lat: 19.1136, lng: 72.8697 }
      ],
      expectedDuration: 25,
      startTime: new Date(),
      estimatedArrival: new Date(Date.now() + 25 * 60000),
      status: 'active',
      currentRiskScore: 10,
      currentRiskLevel: 'LOW'
    });

    await IncidentModel.create({
      userId: testUser._id,
      tripId: sampleTrip._id,
      type: 'Route Deviation Alert',
      description: 'Sample test route deviation incident.',
      location: { lat: 19.0950, lng: 72.8730, address: 'Sample Test Corridor' },
      status: 'Resolved',
      createdAt: new Date(Date.now() - 3600000)
    });
  }

  console.log('Optional development seed completed.');
}

if (require.main === module) {
  seedDatabase()
    .then(() => disconnectDatabase())
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await disconnectDatabase();
      process.exit(1);
    });
}
