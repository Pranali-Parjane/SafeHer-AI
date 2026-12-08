import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ShieldCheck, Phone, Navigation, MapPin } from 'lucide-react';
import axios from 'axios';
import { getApiBaseUrl } from '../services/apiConfig';

export const SafeLocationsScreen: React.FC = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Detecting your GPS location...');

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setStatusMessage('Geolocation is not supported by this browser. Please enable location services.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserCoords([lat, lng]);
        setStatusMessage('');
        axios
          .get(`${getApiBaseUrl()}/api/safe-locations`, { params: { lat, lng } })
          .then((res) => setLocations(Array.isArray(res.data) ? res.data : []))
          .catch(() => setStatusMessage('Unable to fetch nearby safe locations from the backend right now.'));
      },
      () => {
        setStatusMessage('Location permission denied or unavailable. Please enable GPS to view nearby safe locations.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    if (!mapRef.current || !userCoords || locations.length === 0) return;

    if (!leafletMap.current) {
      leafletMap.current = L.map(mapRef.current, { zoomControl: false }).setView(userCoords, 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(leafletMap.current);
    }

    const map = leafletMap.current;

    locations.forEach(loc => {
      const pin = L.divIcon({
        className: 'safe-pin',
        html: `<div style="background-color:#2563eb;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 0 10px rgba(37,99,235,0.7)"></div>`,
        iconSize: [22, 22]
      });

      L.marker([loc.lat, loc.lng], { icon: pin })
        .bindPopup(`<b>${loc.name}</b><br>${loc.address}<br>Walk: ${loc.walkingTimeMin} min`)
        .addTo(map);
    });
    return () => {
      // keep existing cleanup minimal
    };
  }, [locations, userCoords]);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const handleResize = () => {
      leafletMap.current?.invalidateSize();
    };
    window.addEventListener('resize', handleResize);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(el);
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [locations.length, userCoords]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Nearest Safe Locations</h2>
        <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Verified Police Desks, Hospitals &amp; Safe Havens</p>
      </div>

      {statusMessage && (
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem 1rem', color: '#64748b' }}>
          <MapPin size={28} color="#cbd5e1" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ fontSize: '0.85rem', margin: 0 }}>{statusMessage}</p>
        </div>
      )}

      <div className="safe-locations-layout">
        {/* Map View */}
        {userCoords && locations.length > 0 && (
          <div ref={mapRef} className="safe-locations-map" />
        )}

        {/* List */}
        <div className="responsive-cards-grid" style={{ gridColumn: userCoords && locations.length > 0 ? undefined : '1 / -1' }}>
          {locations.map((loc) => (
            <div key={loc.id} className="card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                  <div>
                    <span className="badge-pill badge-green" style={{ fontSize: '0.65rem', marginBottom: '0.25rem' }}>
                      <ShieldCheck size={12} /> VERIFIED {loc.category.toUpperCase()}
                    </span>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{loc.name}</h4>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#2563eb' }}>{loc.distanceKm} km</strong>
                    <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block' }}>{loc.walkingTimeMin} min walk</span>
                  </div>
                </div>

                <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>{loc.address}</p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  className="btn-large btn-primary"
                  style={{ flex: '1 1 160px', padding: '0.5rem 0.75rem', fontSize: '0.8rem' }}
                  onClick={() => window.open(`https://maps.google.com/?q=${loc.lat},${loc.lng}`, '_blank')}
                >
                  <Navigation size={14} /> Navigate to Safety
                </button>
                <button
                  className="btn-large btn-secondary"
                  style={{ flex: '0 1 auto', width: 'auto', padding: '0.5rem 0.9rem', fontSize: '0.8rem' }}
                  onClick={() => alert(`Dialing ${loc.name}: ${loc.phone}`)}
                >
                  <Phone size={14} /> Call
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
