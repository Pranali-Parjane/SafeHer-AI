import axios from 'axios';

export interface GeocodedLocation {
  name: string;
  formattedAddress: string;
  lat: number;
  lng: number;
}

// Built-in autocomplete suggestion database for instant search hits
const PLACE_SUGGESTIONS_DATABASE: GeocodedLocation[] = [
  { name: 'Shirdi', formattedAddress: 'Shirdi, Ahmednagar, Maharashtra, India', lat: 19.7667, lng: 74.4764 },
  { name: 'Pune, Maharashtra', formattedAddress: 'Pune, Maharashtra, India', lat: 18.5204, lng: 73.8567 },
  { name: 'Nashik, Maharashtra', formattedAddress: 'Nashik, Maharashtra, India', lat: 19.9975, lng: 73.7898 },
  { name: 'Mumbai, Maharashtra', formattedAddress: 'Mumbai, Maharashtra, India', lat: 19.0760, lng: 72.8777 },
  { name: 'Chhatrapati Sambhajinagar (Aurangabad)', formattedAddress: 'Chhatrapati Sambhajinagar, Maharashtra, India', lat: 19.8762, lng: 75.3433 },
  { name: 'New Delhi', formattedAddress: 'New Delhi, Delhi, India', lat: 28.6139, lng: 77.2090 },
  { name: 'Bengaluru', formattedAddress: 'Bengaluru, Karnataka, India', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad', formattedAddress: 'Hyderabad, Telangana, India', lat: 17.3850, lng: 78.4867 }
];

/**
 * Searches place autocomplete suggestions as user types.
 */
export async function searchPlaceSuggestions(query: string): Promise<GeocodedLocation[]> {
  const clean = query.trim().toLowerCase();
  if (!clean || clean.length < 2) return [];

  // 1. Filter local suggestion index
  const localMatches = PLACE_SUGGESTIONS_DATABASE.filter(
    (item) => item.name.toLowerCase().includes(clean) || item.formattedAddress.toLowerCase().includes(clean)
  );

  if (localMatches.length > 0) {
    return localMatches;
  }

  // 2. Query OpenStreetMap Nominatim Live Autocomplete API
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(clean)}&limit=5&addressdetails=1`;
    const res = await axios.get(url, { headers: { 'User-Agent': 'SafeHerAI/1.0' }, timeout: 3500 });

    if (res.data && res.data.length > 0) {
      return res.data.map((item: any) => ({
        name: item.display_name.split(',')[0] || clean,
        formattedAddress: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon)
      }));
    }
  } catch (err) {
    console.warn(`[GEOCODING] Nominatim autocomplete offline. No fallback coordinates synthesized.`);
  }

  return [];
}

/**
 * Geocodes a specific address text query.
 */
export async function geocodeLocation(query: string): Promise<GeocodedLocation | null> {
  const suggestions = await searchPlaceSuggestions(query);
  if (suggestions.length > 0) return suggestions[0];
  return null;
}
