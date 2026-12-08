import React, { useEffect, useState } from 'react';
import { Home, Navigation, Users, Activity, User, ShieldCheck, AlertOctagon } from 'lucide-react';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { LoginScreen } from './screens/LoginScreen';
import { HomeScreen } from './screens/HomeScreen';
import { StartJourneyScreen } from './screens/StartJourneyScreen';
import { LiveJourneyScreen } from './screens/LiveJourneyScreen';
import { TrustedContactsScreen } from './screens/TrustedContactsScreen';
import { SafeLocationsScreen } from './screens/SafeLocationsScreen';
import { IncidentHistoryScreen } from './screens/IncidentHistoryScreen';
import { ProfileSettingsScreen } from './screens/ProfileSettingsScreen';
import { PrivacyScreen } from './screens/PrivacyScreen';
import { HandsFreeSOSModal } from './screens/HandsFreeSOSModal';
import { SOSCountdownModal } from './components/SOSCountdownModal';
import axios from 'axios';
import {
  clearStoredAuthToken,
  configureAuthInterceptors,
  getApiBaseUrl,
  getBackendConfigError,
  getStoredAuthToken,
  setStoredAuthToken
} from './services/apiConfig';

export function App() {
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [activeTab, setActiveTab] = useState<'home' | 'journey' | 'contacts' | 'incidents' | 'profile' | 'safe_locations' | 'privacy'>('home');

  const [activeTrip, setActiveTrip] = useState<any>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [isJourneyMonitoring, setIsJourneyMonitoring] = useState(false);

  const [showSOSCountdown, setShowSOSCountdown] = useState(false);
  const [showHandsFreeModal, setShowHandsFreeModal] = useState(false);
  const [isSOSActive, setIsSOSActive] = useState(false);

  const resetSessionToLogin = () => {
    clearStoredAuthToken();
    setUser(null);
    setActiveTrip(null);
    setContacts([]);
    setIncidents([]);
    setIsJourneyMonitoring(false);
    setIsSOSActive(false);
    setActiveTab('home');
    setShowOnboarding(false);
  };

  const syncUserPersistedState = async (switchToActiveJourney = false) => {
    const baseUrl = getApiBaseUrl();
    const [contactsRes, incidentsRes, tripsRes] = await Promise.allSettled([
      axios.get(`${baseUrl}/api/contacts`),
      axios.get(`${baseUrl}/api/incidents`),
      axios.get(`${baseUrl}/api/trips`)
    ]);

    if (contactsRes.status === 'fulfilled' && Array.isArray(contactsRes.value.data)) {
      setContacts(contactsRes.value.data);
    }
    if (incidentsRes.status === 'fulfilled' && Array.isArray(incidentsRes.value.data)) {
      setIncidents(incidentsRes.value.data);
    }
    if (tripsRes.status === 'fulfilled' && Array.isArray(tripsRes.value.data)) {
      const activeBackendTrip = tripsRes.value.data.find(
        (t: any) => t.status === 'active' || t.status === 'alert'
      );
      if (activeBackendTrip) {
        setActiveTrip({ ...activeBackendTrip, journeyId: activeBackendTrip._id });
        setIsJourneyMonitoring(true);
        if (switchToActiveJourney) {
          setActiveTab('journey');
        }
      } else {
        setActiveTrip(null);
        setIsJourneyMonitoring(false);
      }
    }
  };

  const backendConfigError = getBackendConfigError();

  useEffect(() => {
    const ejectInterceptors = configureAuthInterceptors(resetSessionToLogin);

    const existingToken = getStoredAuthToken();
    if (!existingToken || backendConfigError) {
      setIsRestoringSession(false);
      return ejectInterceptors;
    }

    axios
      .get(`${getApiBaseUrl()}/api/auth/me`)
      .then(async (res) => {
        if (res.data?._id) {
          setUser(res.data);
          setShowOnboarding(false);
          await syncUserPersistedState(true);
        } else {
          resetSessionToLogin();
        }
      })
      .catch(() => {
        resetSessionToLogin();
      })
      .finally(() => {
        setIsRestoringSession(false);
      });

    return ejectInterceptors;
  }, []);

  const handleLoginSuccess = async (userData: any, token: string) => {
    setStoredAuthToken(token);
    setUser(userData);
    setShowOnboarding(false);

    // Load authoritative profile and persisted contacts, incidents, and any active trip
    try {
      const profileRes = await axios.get(`${getApiBaseUrl()}/api/auth/me`);
      if (profileRes.data?._id) {
        setUser(profileRes.data);
      }
      await syncUserPersistedState(true);
    } catch {
      // Keep login response user if /me fails transiently; 401 is handled by interceptor
    }
  };

  const handleLogout = () => {
    resetSessionToLogin();
  };

  const handleStartTrip = (tripData: any) => {
    setActiveTrip(tripData);
    setIsJourneyMonitoring(true);
    setActiveTab('journey');
  };

  const handleTriggerSOS = (method = 'discreet_button') => {
    setShowSOSCountdown(false);
    setIsSOSActive(true);
    setActiveTab('journey');
    if (!isJourneyMonitoring) {
      setIsJourneyMonitoring(true);
    }

    const sendEmergency = (latitude: number, longitude: number) => {
      axios.post(`${getApiBaseUrl()}/api/emergency/start`, {
        userName: user?.name || 'Passenger',
        userPhone: user?.phone || 'Not provided',
        triggerType: 'MANUAL_SOS',
        currentLocation: { latitude, longitude }
      }).catch(() => console.log('Backend offline or unauthorized, emergency request not sent.'));
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => sendEmergency(pos.coords.latitude, pos.coords.longitude),
        () => {
          if (activeTrip?.source?.lat !== undefined && activeTrip?.source?.lng !== undefined) {
            sendEmergency(activeTrip.source.lat, activeTrip.source.lng);
          } else {
            console.warn('[SOS] Location permission denied or unavailable; cannot send GPS coordinates.');
          }
        }
      );
    } else if (activeTrip?.source?.lat !== undefined && activeTrip?.source?.lng !== undefined) {
      sendEmergency(activeTrip.source.lat, activeTrip.source.lng);
    }
  };

  if (backendConfigError) {
    return (
      <div className="auth-shell" style={{ padding: '1.5rem' }}>
        <div className="card" style={{ maxWidth: '460px', width: '100%', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#991b1b', padding: '1.25rem', margin: 'auto' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 0.5rem' }}>Configuration Required</h3>
          <p style={{ fontSize: '0.85rem', margin: 0, lineHeight: 1.5 }}>{backendConfigError}</p>
        </div>
      </div>
    );
  }

  if (isRestoringSession) {
    return (
      <div className="auth-shell" style={{ alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: '0.95rem' }}>
        Checking session...
      </div>
    );
  }

  if (showOnboarding && !user) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <OnboardingScreen onComplete={() => setShowOnboarding(false)} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <LoginScreen
            onLoginSuccess={handleLoginSuccess}
            onSwitchToRegister={() => {}}
          />
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: 'home' | 'journey' | 'contacts' | 'incidents' | 'profile'; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home size={20} /> },
    { id: 'journey', label: 'Journey', icon: <Navigation size={20} /> },
    { id: 'contacts', label: 'Contacts', icon: <Users size={20} /> },
    { id: 'incidents', label: 'Incidents', icon: <Activity size={20} /> },
    { id: 'profile', label: 'Profile', icon: <User size={20} /> }
  ];

  const isNavActive = (tabId: string) =>
    activeTab === tabId || (tabId === 'profile' && activeTab === 'privacy') || (tabId === 'home' && activeTab === 'safe_locations');

  return (
    <div className="mobile-wrapper">
      {/* Desktop Sidebar Navigation (>= 1024px) */}
      <aside className="passenger-sidebar">
        <div>
          <div className="passenger-sidebar-brand">
            <ShieldCheck size={28} color="#3b82f6" />
            <div>
              <h2>SafeHer AI</h2>
              <span>Protection Active</span>
            </div>
          </div>

          <nav className="passenger-sidebar-menu" aria-label="Passenger Desktop Navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                className={`sidebar-nav-btn ${isNavActive(item.id) ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button
          className="btn-large btn-danger"
          onClick={() => setShowSOSCountdown(true)}
          style={{ minHeight: '48px', fontSize: '0.92rem' }}
        >
          <AlertOctagon size={18} /> Emergency SOS
        </button>
      </aside>

      {/* Top Header */}
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldCheck size={26} color="#2563eb" />
          <div className="header-user">
            <h2>SafeHer AI</h2>
            <p><span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#16a34a', display: 'inline-block' }} /> Protection Active</p>
          </div>
        </div>

        <div className="header-actions">
          {isSOSActive ? (
            <span className="badge-pill badge-red" style={{ animation: 'pulse 1s infinite' }}>
              EMERGENCY ACTIVE
            </span>
          ) : (
            <button
              onClick={() => setShowHandsFreeModal(true)}
              style={{
                backgroundColor: '#eff6ff',
                color: '#2563eb',
                border: '1px solid #bfdbfe',
                borderRadius: '9999px',
                padding: '0.4rem 0.85rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Hands-Free SOS
            </button>
          )}
          <button
            className="header-sos-btn"
            onClick={() => setShowSOSCountdown(true)}
            title="Trigger Emergency SOS"
          >
            <AlertOctagon size={15} /> SOS
          </button>
        </div>
      </header>

      {/* Tablet Horizontal Navigation (768px - 1023px) */}
      <nav className="tablet-nav" aria-label="Passenger Tablet Navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`tablet-nav-item ${isNavActive(item.id) ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Screen Body */}
      <main className="screen-body">
        <div className="screen-content-inner">
          {activeTab === 'home' && (
            <HomeScreen
              user={user}
              contactsCount={contacts.length}
              primaryContactName={(contacts.find((c) => c.isPrimary) || contacts[0])?.name}
              latestIncident={incidents[0] || null}
              isJourneyActive={isJourneyMonitoring}
              onStartJourneyClick={() => setActiveTab('journey')}
              onViewContactsClick={() => setActiveTab('contacts')}
              onViewIncidentsClick={() => setActiveTab('incidents')}
              onOpenDemoMode={() => setActiveTab('journey')}
            />
          )}

          {activeTab === 'journey' && (
            isJourneyMonitoring ? (
              <LiveJourneyScreen
                tripData={activeTrip}
                onTriggerSOS={() => setShowSOSCountdown(true)}
                onEndJourney={() => {
                  setIsJourneyMonitoring(false);
                  setActiveTrip(null);
                  setIsSOSActive(false);
                  setActiveTab('home');
                }}
              />
            ) : (
              <StartJourneyScreen onStartMonitoring={handleStartTrip} />
            )
          )}

          {activeTab === 'contacts' && (
            <TrustedContactsScreen contacts={contacts} onContactsChange={setContacts} />
          )}
          {activeTab === 'incidents' && (
            <IncidentHistoryScreen incidents={incidents} onIncidentsChange={setIncidents} />
          )}
          {activeTab === 'safe_locations' && <SafeLocationsScreen />}
          {activeTab === 'profile' && (
            <ProfileSettingsScreen
              user={user}
              onLogout={handleLogout}
              onOpenPrivacy={() => setActiveTab('privacy')}
              onOpenHandsFree={() => setShowHandsFreeModal(true)}
            />
          )}
          {activeTab === 'privacy' && <PrivacyScreen onBack={() => setActiveTab('profile')} />}
        </div>
      </main>

      {/* Floating Discreet SOS Button */}
      {!showSOSCountdown && (
        <button 
          className="discreet-sos-btn"
          onClick={() => setShowSOSCountdown(true)}
          title="Discreet Emergency SOS"
        >
          <AlertOctagon size={20} />
          SOS
        </button>
      )}

      {/* Mobile Bottom Navigation (< 768px) */}
      <nav className="bottom-nav" aria-label="Passenger Mobile Navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${isNavActive(item.id) ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* SOS Countdown Modal */}
      {showSOSCountdown && (
        <SOSCountdownModal
          onConfirm={() => handleTriggerSOS('discreet_button')}
          onCancel={() => setShowSOSCountdown(false)}
        />
      )}

      {/* Hands-Free Settings & Voice Trigger Modal */}
      {showHandsFreeModal && (
        <HandsFreeSOSModal
          onTriggerSOS={(method) => {
            setShowHandsFreeModal(false);
            handleTriggerSOS(method);
          }}
          onClose={() => setShowHandsFreeModal(false)}
        />
      )}
    </div>
  );
}

export default App;
