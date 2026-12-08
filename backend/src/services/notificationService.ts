import { UserModel, TrustedContactModel } from '../models/db';

export async function sendEmergencyAlertToContacts(
  userId: string,
  alertDetails: {
    lat: number;
    lng: number;
    activationMethod?: string;
    tripDestination?: string;
    riskScore?: number;
  }
) {
  const user = await UserModel.findById(userId).lean();
  const userName = user ? user.name : 'User';

  const userContacts = await TrustedContactModel.find({ userId }).lean();

  console.log(`[EMERGENCY NOTIFICATION SERVICE] Generating simulated alert log for ${userName} (${userContacts.length} contact(s))...`);

  const googleMapLink = `https://maps.google.com/?q=${alertDetails.lat},${alertDetails.lng}`;

  const message = `EMERGENCY ALERT: ${userName} may need urgent assistance! Current location: ${googleMapLink}. Method: ${alertDetails.activationMethod || 'SOS Button'}. Destination: ${alertDetails.tripDestination || 'In Transit'}. Live location tracking is active.`;

  for (const contact of userContacts) {
    console.log(` -> [SMS SIMULATION ONLY - NOT DELIVERED] Would notify ${contact.name} (${contact.phone}): "${message}"`);
  }

  return {
    success: false,
    delivered: false,
    simulated: true,
    mode: 'simulation',
    contactsNotified: 0,
    contactsMatched: userContacts.length,
    messageSent: message,
    note: 'Notification was simulated in server logs only. No SMS or email provider is configured for real delivery.'
  };
}
