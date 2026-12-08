import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Bus, Train, Car, Shield, ArrowRight, RefreshCw, AlertCircle, Search } from 'lucide-react';
import axios from 'axios';
import { searchPlaceSuggestions, GeocodedLocation } from '../services/geocodingService';
import { fetchDynamicRoute, RouteDetails } from '../services/routingService';
import { getApiBaseUrl } from '../services/apiConfig';

interface StartJourneyProps {
  onStartMonitoring: (tripData: any) => void;
}

export const StartJourneyScreen: React.FC<StartJourneyProps> = ({ onStartMonitoring }) => {
  const [sourceQuery, setSourceQuery] = useState('');
  const [destQuery, setDestQuery] = useState('');
  const [transportType, setTransportType] = useState('Bus');

  const [sourceGeo, setSourceGeo] = useState<GeocodedLocation | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'detecting' | 'ready' | 'denied'>('detecting');
  const [selectedDestGeo, setSelectedDestGeo] = useState<GeocodedLocation | null>(null);

  const [destSuggestions, setDestSuggestions] = useState<GeocodedLocation[]>([]);
  const [showDestDropdown, setShowDestDropdown] = useState(false);

  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [startingTrip, setStartingTrip] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const transportOptions = [
    { label: 'Bus', icon: <Bus size={20} /> },
    { label: 'Metro', icon: <Train size={20} /> },
    { label: 'Train', icon: <Train size={20} /> },
    { label: 'Shared Vehicle', icon: <Car size={20} /> },
    { label: 'Auto', icon: <Car size={20} /> },
    { label: 'Other', icon: <Navigation size={20} /> }
  ];

  const requestLiveLocation = () => {
    setGpsStatus('detecting');
    setErrorMsg('');
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const userPos: GeocodedLocation = {
            name: 'Current Live GPS Location',
            formattedAddress: `Lat: ${pos.coords.latitude.toFixed(4)}, Lng: ${pos.coords.longitude.toFixed(4)}`,
            lat: Number(pos.coords.latitude.toFixed(4)),
            lng: Number(pos.coords.longitude.toFixed(4))
          };
          setSourceGeo(userPos);
          setSourceQuery(`Current Live GPS (${userPos.lat}, ${userPos.lng})`);
          setGpsStatus('ready');
          console.log('[LOCATION] Live GPS Origin fetched:', userPos);
        },
        () => {
          setSourceGeo(null);
          setSourceQuery('');
          setGpsStatus('denied');
          setErrorMsg('Location access is disabled or unavailable. Please enable GPS/location permission in your browser to start a journey.');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setSourceGeo(null);
      setGpsStatus('denied');
      setErrorMsg('Geolocation is not supported by this browser. Please use a device with GPS/location support.');
    }
  };

  // Fetch actual browser GPS position for origin on mount
  useEffect(() => {
    requestLiveLocation();
  }, []);

  // Fetch Place Autocomplete suggestions when destination search input changes
  useEffect(() => {
    if (!destQuery || destQuery.length < 2) {
      setDestSuggestions([]);
      setShowDestDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      const suggestions = await searchPlaceSuggestions(destQuery);
      setDestSuggestions(suggestions);
      setShowDestDropdown(suggestions.length > 0);
    }, 300);

    return () => clearTimeout(timer);
  }, [destQuery]);

  // Recalculate Road Route whenever origin or selected destination changes
  useEffect(() => {
    if (!sourceGeo || !selectedDestGeo) {
      setRouteDetails(null);
      return;
    }

    const computeRoute = async () => {
      setLoadingRoute(true);
      setErrorMsg('');
      try {
        const route = await fetchDynamicRoute(
          { lat: sourceGeo.lat, lng: sourceGeo.lng },
          { lat: selectedDestGeo.lat, lng: selectedDestGeo.lng }
        );
        setRouteDetails(route);
        console.log(`[DESTINATION] Place result selected: ${selectedDestGeo.formattedAddress}`);
        console.log(`[ROUTE] Road distance: ${route.routeDistanceKm} km | Duration: ${route.durationMin} mins | Provider: ${route.provider}`);
      } catch (err: any) {
        setErrorMsg('Failed to calculate road route for selected destination.');
      } finally {
        setLoadingRoute(false);
      }
    };

    computeRoute();
  }, [sourceGeo, selectedDestGeo]);

  const handleSelectSuggestion = (place: GeocodedLocation) => {
    setDestQuery(place.name);
    setSelectedDestGeo(place);
    setShowDestDropdown(false);
  };

  const handleStart = async () => {
    if (!sourceGeo || !routeDetails || !selectedDestGeo || startingTrip) return;

    const formattedRoute = routeDetails.polyline.map((p) => ({ lat: p[0], lng: p[1] }));

    const payload = {
      source: { name: sourceGeo.name, lat: sourceGeo.lat, lng: sourceGeo.lng },
      destination: {
        name: selectedDestGeo.name,
        formattedAddress: selectedDestGeo.formattedAddress,
        lat: selectedDestGeo.lat,
        lng: selectedDestGeo.lng
      },
      transportType,
      expectedDuration: routeDetails.durationMin,
      expectedDistanceKm: routeDetails.routeDistanceKm,
      expectedRoute: formattedRoute,
      routingProvider: routeDetails.provider
    };

    setStartingTrip(true);
    setErrorMsg('');
    try {
      const baseUrl = getApiBaseUrl();
      const res = await axios.post(`${baseUrl}/api/trips`, payload);
      if (!res.data || !res.data._id) {
        setErrorMsg('Server did not return a valid journey ID. Please try again.');
        return;
      }

      const tripData = {
        ...res.data,
        expectedDistanceKm: payload.expectedDistanceKm,
        routingProvider: payload.routingProvider,
        journeyId: res.data._id
      };

      onStartMonitoring(tripData);
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        setErrorMsg(err?.response?.data?.message || 'Unable to start journey on server. Please check your connection and try again.');
      }
    } finally {
      setStartingTrip(false);
    }
  };

  return (
    <div className="start-journey-layout">
      <div className="card">
        <h3 className="card-title">Set Up Your Journey</h3>
        <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
          Select your place destination from search suggestions for real road navigation.
        </p>

        {errorMsg && (
          <div style={{ backgroundColor: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} /> {errorMsg}
          </div>
        )}

        {/* Source Input */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>
              Starting Point (Origin GPS)
            </label>
            <button
              type="button"
              onClick={requestLiveLocation}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {gpsStatus === 'detecting' ? 'Detecting GPS...' : 'Refresh GPS'}
            </button>
          </div>
          <div style={{ position: 'relative' }}>
            <MapPin size={18} color={gpsStatus === 'ready' ? '#16a34a' : '#94a3b8'} style={{ position: 'absolute', left: '12px', top: '14px' }} />
            <input
              type="text"
              value={sourceQuery}
              readOnly
              placeholder={gpsStatus === 'detecting' ? 'Detecting your live GPS location...' : 'Enable browser location permission'}
              style={{
                width: '100%',
                padding: '0.75rem 0.75rem 0.75rem 2.4rem',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                fontWeight: 500,
                backgroundColor: '#f8fafc'
              }}
            />
          </div>
        </div>

        {/* Destination Place Autocomplete Search Input */}
        <div style={{ marginBottom: '1.25rem', position: 'relative' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
            Destination (Search & Select Place Suggestion)
          </label>
          <div style={{ position: 'relative' }}>
            <Search size={18} color="#dc2626" style={{ position: 'absolute', left: '12px', top: '14px' }} />
            <input
              type="text"
              value={destQuery}
              onChange={(e) => {
                setDestQuery(e.target.value);
                if (selectedDestGeo && e.target.value !== selectedDestGeo.name) {
                  setSelectedDestGeo(null);
                  setRouteDetails(null);
                }
              }}
              onFocus={() => { if (destSuggestions.length > 0) setShowDestDropdown(true); }}
              placeholder="Type place: e.g. Shirdi, Pune, Mumbai, Nashik..."
              style={{
                width: '100%',
                padding: '0.75rem 0.75rem 0.75rem 2.4rem',
                borderRadius: '10px',
                border: selectedDestGeo ? '2px solid #16a34a' : '1px solid #cbd5e1',
                fontSize: '0.9rem',
                fontWeight: 500
              }}
            />
          </div>

          {/* Place Autocomplete Suggestions Dropdown */}
          {showDestDropdown && destSuggestions.length > 0 && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
              zIndex: 100,
              maxHeight: '220px',
              overflowY: 'auto',
              marginTop: '4px'
            }}>
              {destSuggestions.map((place, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSelectSuggestion(place)}
                  style={{
                    padding: '0.75rem 1rem',
                    borderBottom: idx < destSuggestions.length - 1 ? '1px solid #f1f5f9' : 'none',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                  className="suggestion-item"
                >
                  <strong style={{ color: '#0f172a', display: 'block' }}>{place.name}</strong>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{place.formattedAddress}</span>
                </div>
              ))}
            </div>
          )}

          {/* Quick Place Selection Chips */}
          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.65rem', flexWrap: 'wrap' }}>
            {[
              { name: 'Shirdi', formattedAddress: 'Shirdi, Ahmednagar, Maharashtra, India', lat: 19.7667, lng: 74.4764 },
              { name: 'Pune, Maharashtra', formattedAddress: 'Pune, Maharashtra, India', lat: 18.5204, lng: 73.8567 },
              { name: 'Mumbai, Maharashtra', formattedAddress: 'Mumbai, Maharashtra, India', lat: 19.0760, lng: 72.8777 },
              { name: 'Nashik, Maharashtra', formattedAddress: 'Nashik, Maharashtra, India', lat: 19.9975, lng: 73.7898 }
            ].map((chip) => (
              <button
                key={chip.name}
                type="button"
                onClick={() => handleSelectSuggestion(chip)}
                style={{
                  backgroundColor: selectedDestGeo?.name === chip.name ? '#eff6ff' : '#f1f5f9',
                  border: selectedDestGeo?.name === chip.name ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  borderRadius: '9999px',
                  padding: '0.25rem 0.65rem',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: selectedDestGeo?.name === chip.name ? '#2563eb' : '#334155'
                }}
              >
                {chip.name}
              </button>
            ))}
          </div>
        </div>

        {/* Mode of Transport */}
        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.5rem' }}>
          Mode of Transport
        </label>
        <div className="transport-grid">
          {transportOptions.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setTransportType(opt.label)}
              style={{
                padding: '0.65rem 0.5rem',
                borderRadius: '10px',
                border: transportType === opt.label ? '2px solid #2563eb' : '1px solid #e2e8f0',
                backgroundColor: transportType === opt.label ? '#eff6ff' : '#ffffff',
                color: transportType === opt.label ? '#2563eb' : '#475569',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Road Routing Telemetry Card & Launch Action */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <div>
          <h3 className="card-title">Route Preview &amp; Safety Corridor</h3>
          <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
            0.5 km corridor geofence &amp; Isolation Forest anomaly engine activate on start.
          </p>
        </div>

        <div style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0' }}>
          {loadingRoute ? (
            <div style={{ textAlign: 'center', color: '#2563eb', padding: '0.5rem', fontSize: '0.85rem' }}>
              <RefreshCw size={18} style={{ animation: 'spin 1s infinite' }} /> Querying road routing engine...
            </div>
          ) : routeDetails && selectedDestGeo ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
                <span style={{ color: '#64748b' }}>Selected Destination:</span>
                <strong style={{ color: '#0f172a' }}>{selectedDestGeo.name}</strong>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.65rem' }}>
                {selectedDestGeo.formattedAddress}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
                <span style={{ color: '#64748b' }}>Actual Driving Road Distance:</span>
                <strong style={{ color: '#2563eb', fontSize: '0.98rem' }}>{routeDetails.routeDistanceKm} km</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
                <span style={{ color: '#64748b' }}>Estimated Driving Time (ETA):</span>
                <strong style={{ color: '#0f172a' }}>{routeDetails.durationMin} mins</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.78rem', marginTop: '0.45rem', paddingTop: '0.45rem', borderTop: '1px solid #e2e8f0' }}>
                <span style={{ color: '#94a3b8' }}>Routing Provider:</span>
                <span style={{ color: '#16a34a', fontWeight: 600 }}>{routeDetails.provider}</span>
              </div>
            </>
          ) : (
            <div style={{ color: '#64748b', fontSize: '0.82rem', textAlign: 'center', padding: '0.75rem 0.5rem' }}>
              Select a place suggestion to calculate road distance &amp; route.
            </div>
          )}
        </div>

        <button
          className="btn-large btn-primary"
          onClick={handleStart}
          disabled={loadingRoute || startingTrip || !sourceGeo || !selectedDestGeo || !routeDetails}
        >
          <Shield size={18} /> {startingTrip ? 'Starting Journey...' : 'Start Monitoring Journey'} <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
};
