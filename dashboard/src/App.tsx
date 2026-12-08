import React, { useEffect, useRef, useState } from 'react';
import { Shield, Navigation, AlertTriangle, FileText, Activity, RefreshCw, LogOut, Menu, X } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';
import { MetricsHeader } from './components/MetricsHeader';
import { MapComponent } from './components/MapComponent';
import { AlertsTable } from './components/AlertsTable';
import { MLTelemetryPanel } from './components/MLTelemetryPanel';
import { LiveJourneysScreen } from './screens/LiveJourneysScreen';
import { ActiveEmergenciesScreen } from './screens/ActiveEmergenciesScreen';
import { IncidentAuditsScreen } from './screens/IncidentAuditsScreen';
import { AuthorityLoginScreen } from './screens/AuthorityLoginScreen';
import {
  AUTHORITY_TOKEN_STORAGE_KEY,
  getApiBaseUrl,
  getBackendConfigError,
  getSocketUrl
} from './services/apiConfig';

const AUTHORITY_TOKEN_KEY = AUTHORITY_TOKEN_STORAGE_KEY;

const EMPTY_METRICS = {
  activeJourneysCount: 0,
  activeAlertsCount: 0,
  highRiskEventsCount: 0,
  resolvedIncidentsCount: 0
};

export function App() {
  const [activeModule, setActiveModule] = useState<'overview' | 'journeys' | 'emergencies' | 'incidents'>('overview');

  const [metrics, setMetrics] = useState(EMPTY_METRICS);
  const [activeJourneys, setActiveJourneys] = useState<any[]>([]);
  const [emergencySessions, setEmergencySessions] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authorityUser, setAuthorityUser] = useState<any | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  const getAuthorityAuthHeaders = () => {
    try {
      const token = window.localStorage.getItem(AUTHORITY_TOKEN_KEY);
      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch {
      return {};
    }
  };

  const clearAuthoritySession = (message: string | null = null) => {
    try {
      window.localStorage.removeItem(AUTHORITY_TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setIsConnected(false);
    setAuthorityUser(null);
    setIsLoading(false);
    setActiveJourneys([]);
    setEmergencySessions([]);
    setAlerts([]);
    setIncidents([]);
    setSelectedIncident(null);
    setMetrics(EMPTY_METRICS);
    setAuthError(message);
  };

  const handleAuthorityLoginSuccess = (userData: any, token: string) => {
    if (!token || userData?.role !== 'authority') {
      clearAuthoritySession('Access denied: authority role required.');
      return;
    }
    try {
      window.localStorage.setItem(AUTHORITY_TOKEN_KEY, token);
    } catch {
      // Ignore storage errors
    }
    setAuthError(null);
    setAuthorityUser(userData);
  };

  const handleLogout = () => {
    clearAuthoritySession(null);
  };

  const backendConfigError = getBackendConfigError();
  const backendUrl = backendConfigError ? '' : getApiBaseUrl();
  const socketUrl = backendConfigError ? '' : getSocketUrl();

  // Validate stored authority token on load/refresh before fetching protected telemetry
  useEffect(() => {
    let storedToken: string | null = null;
    try {
      storedToken = window.localStorage.getItem(AUTHORITY_TOKEN_KEY);
    } catch {
      storedToken = null;
    }

    if (!storedToken || backendConfigError) {
      setIsCheckingAuth(false);
      return;
    }

    axios.get(`${backendUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${storedToken}` }
    })
      .then((res) => {
        if (res.data?.role === 'authority') {
          setAuthorityUser(res.data);
          setAuthError(null);
        } else {
          clearAuthoritySession('Access denied: an authority account is required.');
        }
      })
      .catch((err) => {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          clearAuthoritySession('Session expired or invalid. Please sign in again.');
        } else {
          clearAuthoritySession('Unable to verify authority session with backend.');
        }
      })
      .finally(() => {
        setIsCheckingAuth(false);
      });
  }, []);

  // Sync client-side URL path on mount & tab click
  useEffect(() => {
    const path = window.location.pathname;
    if (path.includes('/live-journeys')) setActiveModule('journeys');
    else if (path.includes('/emergency-alerts')) setActiveModule('emergencies');
    else if (path.includes('/incident-audits')) setActiveModule('incidents');
    else setActiveModule('overview');
  }, []);

  const navigateToModule = (module: 'overview' | 'journeys' | 'emergencies' | 'incidents') => {
    setActiveModule(module);
    setMobileNavOpen(false);
    const pathMap = {
      overview: '/dashboard',
      journeys: '/live-journeys',
      emergencies: '/emergency-alerts',
      incidents: '/incident-audits'
    };
    window.history.pushState({}, '', pathMap[module]);
  };

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setAuthError(null);
    const headers = getAuthorityAuthHeaders();
    try {
      // 1. Overview & Active Journeys
      const overviewRes = await axios.get(`${backendUrl}/api/dashboard`, { headers });
      const journeysRes = await axios.get(`${backendUrl}/api/dashboard/journeys`, { headers });
      setActiveJourneys(journeysRes.data || overviewRes.data.activeJourneys || []);

      // 2. Active Emergencies
      const emgRes = await axios.get(`${backendUrl}/api/emergency/active/all`, { headers });
      const activeEmgs = (emgRes.data && Array.isArray(emgRes.data))
        ? emgRes.data.filter((s: any) => s.emergencyStatus !== 'RESOLVED' && s.liveLocationEnabled)
        : [];
      setEmergencySessions(activeEmgs);

      // Standard SOS Feed
      const alertsRes = await axios.get(`${backendUrl}/api/dashboard/alerts`, { headers });
      setAlerts(alertsRes.data || []);

      // 3. Historical Incident Audits
      const incRes = await axios.get(`${backendUrl}/api/dashboard/incidents`, { headers });
      setIncidents(incRes.data || []);

      // Dynamic Metrics Computation (actual backend counts, zero when empty)
      const journeysList = journeysRes.data || overviewRes.data?.activeJourneys || [];
      const alertsList = alertsRes.data || [];
      const incidentsList = incRes.data || [];
      const backendHighRiskCount = overviewRes.data?.metrics?.highRiskEventsCount ?? 0;
      const emergencyHighRiskCount = activeEmgs.filter((s: any) => s.riskLevel === 'HIGH' || s.riskLevel === 'CRITICAL').length;

      setMetrics({
        activeJourneysCount: journeysList.length,
        activeAlertsCount: activeEmgs.length > 0 ? activeEmgs.length : alertsList.length,
        highRiskEventsCount: Math.max(backendHighRiskCount, emergencyHighRiskCount),
        resolvedIncidentsCount: incidentsList.length
      });
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        clearAuthoritySession('Authority authentication expired or unauthorized. Please sign in again.');
      } else {
        console.warn('[DASHBOARD API] Backend connection offline or starting up.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authorityUser || authorityUser.role !== 'authority') {
      return;
    }

    fetchDashboardData();

    // Setup Socket.IO real-time connection with authenticated authority token
    let authToken: string | undefined;
    try {
      authToken = window.localStorage.getItem(AUTHORITY_TOKEN_KEY) || undefined;
    } catch {
      authToken = undefined;
    }

    const socket: Socket = io(socketUrl, {
      auth: authToken ? { token: authToken } : undefined,
      reconnectionAttempts: 10,
      timeout: 5000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('join_dashboard');
    });

    socket.on('connect_error', (err) => {
      setIsConnected(false);
      const msg = err?.message?.toLowerCase() || '';
      if (msg.includes('auth') || msg.includes('token') || msg.includes('unauthorized')) {
        clearAuthoritySession('Live telemetry connection rejected: authority authentication required.');
      }
    });

    socket.on('auth_error', (payload: any) => {
      clearAuthoritySession(payload?.message || 'Unauthorized Socket.IO dashboard access.');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Real-Time Event: Emergency Session Started (EMG-2026-XXXX)
    socket.on('emergency_session_started', (session: any) => {
      console.log('[SOCKET] Emergency Session Started:', session.emergencyId);
      setEmergencySessions((prev) => [session, ...prev.filter((s) => s.emergencyId !== session.emergencyId)]);
      setMetrics((m) => ({ ...m, activeAlertsCount: m.activeAlertsCount + 1 }));
    });

    // Real-Time Event: Emergency Live Location Update (Moving Marker)
    socket.on('emergency_location_update', (updateData: any) => {
      console.log('[SOCKET] Emergency Live Location Update:', updateData.emergencyId, updateData.currentLocation);
      setEmergencySessions((prev) =>
        prev.map((s) => {
          if (s.emergencyId === updateData.emergencyId) {
            return {
              ...s,
              currentLocation: updateData.currentLocation,
              routeDistanceKm: updateData.routeDistanceKm,
              estimatedDurationMinutes: updateData.estimatedDurationMinutes,
              lastLocationUpdate: updateData.lastLocationUpdate
            };
          }
          return s;
        })
      );
    });

    // Real-Time Event: Emergency Resolved
    socket.on('emergency_resolved', (data: any) => {
      console.log('[SOCKET] Emergency Resolved:', data.emergencyId);
      setEmergencySessions((prev) => prev.filter((s) => s.emergencyId !== data.emergencyId));
      setMetrics((m) => ({
        ...m,
        activeAlertsCount: Math.max(0, m.activeAlertsCount - 1),
        resolvedIncidentsCount: m.resolvedIncidentsCount + 1
      }));
      // Refresh incidents to show newly resolved incident audit record
      axios.get(`${backendUrl}/api/dashboard/incidents`, { headers: getAuthorityAuthHeaders() })
        .then((res) => setIncidents(res.data || []))
        .catch((err) => {
          if (err?.response?.status === 401 || err?.response?.status === 403) {
            clearAuthoritySession('Authority authentication expired or unauthorized. Please sign in again.');
          }
        });
    });

    // Real-Time Event: New Journey Started
    socket.on('journey:started', (newTrip: any) => {
      console.log('[SOCKET] New Journey Started:', newTrip._id);
      setActiveJourneys((prev) => {
        if (prev.some((j) => j._id === newTrip._id || j.journeyId === newTrip._id)) return prev;
        const formatted = {
          _id: newTrip._id,
          journeyId: newTrip._id,
          userId: newTrip.userId,
          userName: newTrip.userName || 'Passenger',
          userPhone: newTrip.userPhone || 'Not provided',
          vehicleId: 'VEHICLE-A101',
          transportType: newTrip.transportType || 'Bus',
          source: newTrip.source,
          destination: newTrip.destination,
          currentLocation: newTrip.source ? { lat: newTrip.source.lat, lng: newTrip.source.lng } : null,
          speedKmh: 0,
          remainingDistanceKm: newTrip.expectedDistanceKm || 0,
          etaMinutes: newTrip.expectedDuration || 0,
          distFromRouteMeters: 0,
          routeStatus: 'ON ROUTE',
          safetyStatus: newTrip.currentRiskLevel || 'LOW',
          riskScore: newTrip.currentRiskScore ?? 0,
          lastUpdated: new Date(),
          expectedRoute: newTrip.expectedRoute,
          mlFeatures: null,
          isolationForestPrediction: null
        };
        return [formatted, ...prev];
      });
      setMetrics((m) => ({ ...m, activeJourneysCount: m.activeJourneysCount + 1 }));
    });

    // Helper: Update Active Journey Location
    const handleJourneyLocation = (data: any) => {
      const tripId = data.tripId || data.journeyId;
      const lat = data.latitude ?? data.currentLocation?.lat;
      const lng = data.longitude ?? data.currentLocation?.lng;
      if (lat === undefined || lng === undefined) return;

      console.log('[SOCKET] Vehicle Location Update:', tripId, lat, lng);
      setActiveJourneys((prev) =>
        prev.map((j) => {
          if (j._id === tripId || j.journeyId === tripId) {
            const distFromRoute = data.distFromRouteMeters ?? j.distFromRouteMeters ?? 0;
            return {
              ...j,
              currentLocation: { lat, lng },
              speedKmh: data.speed ?? j.speedKmh ?? 0,
              safetyStatus: data.riskLevel ?? j.safetyStatus ?? 'LOW',
              riskScore: data.riskScore ?? j.riskScore ?? 0,
              distFromRouteMeters: distFromRoute,
              routeStatus: distFromRoute > 500 ? 'OFF ROUTE' : 'ON ROUTE',
              remainingDistanceKm: data.distToDestKm ?? data.distanceRemainingKm ?? j.remainingDistanceKm,
              etaMinutes: data.distToDestKm ? Math.max(1, Math.round((data.distToDestKm / 35) * 60)) : j.etaMinutes,
              mlFeatures: data.mlFeatures ?? j.mlFeatures,
              isolationForestPrediction: data.isolationForestPrediction ?? j.isolationForestPrediction,
              lastUpdated: new Date()
            };
          }
          return j;
        })
      );
    };

    // Real-Time Events: Live Location Update
    socket.on('live_location_update', handleJourneyLocation);
    socket.on('location_update', handleJourneyLocation);
    socket.on('journey:location-update', handleJourneyLocation);

    // Real-Time Event: Journey Ended
    socket.on('journey:ended', (data: any) => {
      const tripId = data.tripId || data.journeyId;
      console.log('[SOCKET] Journey Ended:', tripId);
      setActiveJourneys((prev) => prev.filter((j) => j._id !== tripId && j.journeyId !== tripId));
      setMetrics((m) => ({ ...m, activeJourneysCount: Math.max(0, m.activeJourneysCount - 1) }));
    });

    return () => {
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      setIsConnected(false);
    };
  }, [authorityUser?._id]);

  const handleResolveEmergency = async (emergencyId: string) => {
    const headers = getAuthorityAuthHeaders();
    try {
      await axios.post(
        `${backendUrl}/api/emergency/resolve`,
        { emergencyId, resolvedBy: authorityUser?.name || 'Authority Admin' },
        { headers }
      );
    } catch (e: any) {
      if (e?.response?.status === 401 || e?.response?.status === 403) {
        clearAuthoritySession('Authority authorization required to resolve emergency alerts. Please sign in again.');
        return;
      }
      console.warn('[DASHBOARD] Resolve emergency fallback.');
    }
    setEmergencySessions((prev) => prev.filter((s) => s.emergencyId !== emergencyId));
    setMetrics((m) => ({
      ...m,
      activeAlertsCount: Math.max(0, m.activeAlertsCount - 1),
      resolvedIncidentsCount: m.resolvedIncidentsCount + 1
    }));
    // Re-fetch historical incidents to display new audit record
    setTimeout(() => {
      axios.get(`${backendUrl}/api/dashboard/incidents`, { headers: getAuthorityAuthHeaders() })
        .then((res) => setIncidents(res.data || []))
        .catch((err) => {
          if (err?.response?.status === 401 || err?.response?.status === 403) {
            clearAuthoritySession('Authority session expired or unauthorized. Please sign in again.');
          }
        });
    }, 500);
  };

  if (backendConfigError) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a', padding: '1.5rem' }}>
        <div className="card" style={{ maxWidth: '460px', width: '100%', padding: '1.75rem', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#991b1b' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 0.5rem' }}>Configuration Required</h2>
          <p style={{ fontSize: '0.9rem', margin: 0, lineHeight: 1.5 }}>{backendConfigError}</p>
        </div>
      </div>
    );
  }

  if (isCheckingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f6f9', color: '#64748b' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={28} className="spin-icon" style={{ margin: '0 auto 0.75rem', color: '#2563eb' }} />
          <p style={{ fontWeight: 700, fontSize: '0.95rem', margin: 0 }}>Verifying authority session...</p>
        </div>
      </div>
    );
  }

  if (!authorityUser || authorityUser.role !== 'authority') {
    return (
      <AuthorityLoginScreen
        backendUrl={backendUrl}
        initialError={authError}
        onLoginSuccess={handleAuthorityLoginSuccess}
      />
    );
  }

  const moduleItems: Array<{ id: 'overview' | 'journeys' | 'emergencies' | 'incidents'; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Dashboard Overview', shortLabel: 'Overview', icon: <Activity size={18} /> },
    { id: 'journeys', label: 'Live Journey Tracking', shortLabel: 'Journeys', icon: <Navigation size={18} /> },
    { id: 'emergencies', label: 'Active Emergency Alerts', shortLabel: 'Emergencies', icon: <AlertTriangle size={18} /> },
    { id: 'incidents', label: 'Incident Audits', shortLabel: 'Audits', icon: <FileText size={18} /> }
  ];

  return (
    <div className="dashboard-container">
      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Shield size={26} color="#2563eb" />
          <span>SafeHer AI</span>
          <button
            className="sidebar-close-btn"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <ul className="sidebar-menu">
          {moduleItems.map((item) => (
            <li
              key={item.id}
              className={`sidebar-item ${activeModule === item.id ? 'active' : ''}`}
              onClick={() => navigateToModule(item.id)}
              style={{ cursor: 'pointer' }}
            >
              {item.icon} {item.label}
            </li>
          ))}
        </ul>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="top-bar">
          <div className="top-bar-title">
            <button
              className="mobile-menu-toggle"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h1>SafeHer AI</h1>
          </div>

          <div className="top-bar-actions">
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569' }}>
              {authorityUser.name}
            </span>
            <button className="btn btn-secondary" onClick={fetchDashboardData} title="Refresh Telemetry">
              <RefreshCw size={14} /> Refresh
            </button>
            <div className={`status-badge ${isConnected ? 'online' : 'offline'}`}>
              <div className="pulse-dot"></div>
              {isConnected ? 'LIVE DATA (WebSockets)' : 'RECONNECTING'}
            </div>
            <button className="btn btn-secondary" onClick={handleLogout} title="Sign Out">
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </header>

        {/* Compact Horizontal Module Strip (< 1024px) */}
        <nav className="mobile-module-strip" aria-label="Authority Dashboard Modules">
          {moduleItems.map((item) => (
            <button
              key={item.id}
              className={`mobile-module-pill ${activeModule === item.id ? 'active' : ''}`}
              onClick={() => navigateToModule(item.id)}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          ))}
        </nav>

        <div className="content-body">
          {authError && (
            <div style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              marginBottom: '1rem',
              fontSize: '0.88rem',
              fontWeight: 600
            }}>
              {authError}
            </div>
          )}
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
              <RefreshCw size={32} className="spin-icon" style={{ margin: '0 auto 0.75rem', color: '#2563eb' }} />
              <p style={{ fontWeight: 800, fontSize: '1rem' }}>
                {activeModule === 'overview'
                  ? 'Loading safety control overview...'
                  : activeModule === 'journeys'
                  ? 'Loading live journeys telemetry...'
                  : activeModule === 'emergencies'
                  ? 'Loading emergency alerts feed...'
                  : 'Loading historical incident audits...'}
              </p>
            </div>
          ) : (
            <>
              {/* Module 1: Dashboard Overview */}
              {activeModule === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <MetricsHeader metrics={metrics} />

                  <div className="dashboard-split">
                    <div className="card">
                      <div className="card-header">
                        <h3>City Public Transport Live Monitoring Map</h3>
                        <span className="badge badge-low">Geofence Corridor Active (0.5 km)</span>
                      </div>
                      <div style={{ padding: '1rem' }}>
                        <MapComponent
                          activeJourneys={activeJourneys}
                          activeAlerts={alerts}
                          emergencySessions={emergencySessions}
                          selectedIncident={selectedIncident}
                        />
                      </div>
                    </div>

                    <MLTelemetryPanel selectedIncident={selectedIncident} activeJourneys={activeJourneys} />
                  </div>

                  <div className="card">
                    <div className="card-header">
                      <h3>Active Emergency Alerts & Telemetry Feed</h3>
                      <span className="badge badge-critical">Real-Time Escalation Feed</span>
                    </div>
                    <AlertsTable
                      alerts={emergencySessions.length > 0 ? emergencySessions : alerts}
                      onSelectAlert={(alert) => setSelectedIncident(alert)}
                      onResolveAlert={(id) => handleResolveEmergency(id)}
                    />
                  </div>
                </div>
              )}

              {/* Module 2: Live Journey Tracking */}
              {activeModule === 'journeys' && (
                <LiveJourneysScreen journeys={activeJourneys} />
              )}

              {/* Module 3: Active Emergency Alerts */}
              {activeModule === 'emergencies' && (
                <ActiveEmergenciesScreen
                  emergencySessions={emergencySessions}
                  onResolveEmergency={handleResolveEmergency}
                />
              )}

              {/* Module 4: Incident Audits */}
              {activeModule === 'incidents' && (
                <IncidentAuditsScreen incidents={incidents} />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
