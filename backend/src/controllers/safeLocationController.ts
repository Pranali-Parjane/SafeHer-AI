import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { searchNearbySafeLocations } from '../services/emergencyService';

export interface SafeLocation {
  id: string;
  name: string;
  category: 'Police Station' | 'Hospital' | 'Fire Station' | 'Emergency Services' | 'Other Verified Safe Location';
  lat: number;
  lng: number;
  address: string;
  phone: string;
  isVerified: boolean;
  distanceKm?: number;
  walkingTimeMin?: number;
}

export async function getSafeLocations(req: AuthRequest, res: Response) {
  try {
    const { lat, lng, radius } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude (lat) and longitude (lng) query parameters are required.' });
    }
    const userLat = parseFloat(lat as string);
    const userLng = parseFloat(lng as string);
    if (Number.isNaN(userLat) || Number.isNaN(userLng)) {
      return res.status(400).json({ error: 'Invalid lat or lng coordinates.' });
    }
    const searchRadius = radius ? parseFloat(radius as string) : 5;

    const dynamicResults = await searchNearbySafeLocations(userLat, userLng, searchRadius);

    const results = dynamicResults.map(loc => {
      const walkingTimeMin = Math.round(((loc.distanceKm || 1) / 4.5) * 60);
      return {
        id: loc.placeId,
        name: loc.name,
        category: loc.category,
        lat: loc.latitude,
        lng: loc.longitude,
        address: loc.address,
        phone: loc.phone,
        isVerified: true,
        distanceKm: loc.distanceKm,
        walkingTimeMin
      };
    });

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch dynamic safe locations', details: err.message });
  }
}

