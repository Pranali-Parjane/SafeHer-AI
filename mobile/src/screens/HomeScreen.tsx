import React from 'react';
import { ShieldCheck, Navigation, Users, AlertTriangle, ChevronRight, Activity, Zap } from 'lucide-react';

interface HomeProps {
  user: any;
  contactsCount: number;
  primaryContactName?: string;
  latestIncident?: { type: string; status: string; createdAt?: string; description?: string } | null;
  isJourneyActive?: boolean;
  onStartJourneyClick: () => void;
  onViewContactsClick: () => void;
  onViewIncidentsClick: () => void;
  onOpenDemoMode: () => void;
}

export const HomeScreen: React.FC<HomeProps> = ({
  user,
  contactsCount,
  primaryContactName,
  latestIncident,
  isJourneyActive = false,
  onStartJourneyClick,
  onViewContactsClick,
  onViewIncidentsClick,
  onOpenDemoMode
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Welcome Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
            Good evening, {user?.name ? user.name.split(' ')[0] : 'Traveler'}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.15rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16a34a' }} />
            <span style={{ fontSize: '0.85rem', color: '#16a34a', fontWeight: 600 }}>You're safe</span>
          </div>
        </div>

        {/* Development-only Simulation Shortcut */}
        {import.meta.env.DEV && (
          <button
            onClick={onOpenDemoMode}
            style={{
              backgroundColor: '#eff6ff',
              color: '#2563eb',
              border: '1px solid #bfdbfe',
              borderRadius: '9999px',
              padding: '0.45rem 0.9rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              cursor: 'pointer'
            }}
          >
            <Zap size={14} /> Demo Simulation
          </button>
        )}
      </div>

      {/* Responsive Home Content Grid */}
      <div className="home-grid">
        {/* Hero Action Card: Start Journey */}
        <div
          className="card home-hero-col"
          style={{
            background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
            color: '#ffffff',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '12px' }}>
                <Navigation size={24} color="#ffffff" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#ffffff' }}>Start a Safe Journey</h3>
                <p style={{ fontSize: '0.8rem', opacity: 0.9 }}>Bus • Metro • Local Train • Auto • Shared</p>
              </div>
            </div>

            <p style={{ fontSize: '0.88rem', opacity: 0.95, lineHeight: 1.55, marginBottom: '1.35rem' }}>
              Monitor your route in real time with AI anomaly detection and 0.5 km corridor geofencing.
            </p>
          </div>

          <button
            className="btn-large"
            style={{ backgroundColor: '#ffffff', color: '#1e40af', fontWeight: 800 }}
            onClick={onStartJourneyClick}
          >
            {isJourneyActive ? 'Resume Active Journey' : 'Start Journey'} <ChevronRight size={18} />
          </button>
        </div>

        {/* Status, Contacts & Incidents Stack */}
        <div className="home-side-stack">
          {/* Status Card */}
          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', padding: '1rem 1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ backgroundColor: '#f0fdf4', color: '#16a34a', padding: '0.6rem', borderRadius: '12px' }}>
                <ShieldCheck size={22} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>Journey Protection</h4>
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Active • Location Monitoring ON</span>
              </div>
            </div>
            <span className="badge-pill badge-green">ACTIVE</span>
          </div>

          {/* Emergency Contacts Card */}
          <div className="card" onClick={onViewContactsClick} style={{ cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={18} color="#2563eb" />
                <h4 className="card-title" style={{ marginBottom: 0 }}>Trusted Contacts</h4>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#2563eb', fontWeight: 700 }}>{contactsCount} Added</span>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.45 }}>
              {contactsCount > 0 && primaryContactName
                ? `Primary contact: ${primaryContactName}. Auto-notified on route anomaly or SOS.`
                : 'No trusted contacts added yet. Tap to add emergency contacts.'}
            </p>
          </div>

          {/* Recent Incident Card */}
          <div className="card" onClick={onViewIncidentsClick} style={{ cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} color="#ea580c" />
                <h4 className="card-title" style={{ marginBottom: 0 }}>Recent Incident Record</h4>
              </div>
              <span className={`badge-pill ${!latestIncident || latestIncident.status === 'Resolved' ? 'badge-green' : 'badge-red'}`}>
                {latestIncident ? latestIncident.status.toUpperCase() : 'UP TO DATE'}
              </span>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#334155', fontWeight: 600 }}>
              {latestIncident ? latestIncident.type : 'No recent incidents recorded'}
            </p>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              {latestIncident?.createdAt
                ? new Date(latestIncident.createdAt).toLocaleString()
                : 'Your safety alerts and audit history will appear here.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
