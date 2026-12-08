import React, { useState } from 'react';
import { User, Shield, Bell, Lock, LogOut, ChevronRight, Sliders } from 'lucide-react';

interface ProfileProps {
  user: any;
  onLogout: () => void;
  onOpenPrivacy: () => void;
  onOpenHandsFree: () => void;
}

export const ProfileSettingsScreen: React.FC<ProfileProps> = ({
  user,
  onLogout,
  onOpenPrivacy,
  onOpenHandsFree
}) => {
  const [sosCountdownDuration, setSosCountdownDuration] = useState(5);
  const [corridorRadius, setCorridorRadius] = useState(0.5);

  return (
    <div className="responsive-2col">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
        {/* User Card */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <div style={{
            width: '56px',
            height: '56px',
            flexShrink: 0,
            borderRadius: '50%',
            backgroundColor: '#eff6ff',
            color: '#2563eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.2rem',
            fontWeight: 800
          }}>
            {user?.name ? user.name.charAt(0).toUpperCase() : 'P'}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, overflowWrap: 'anywhere' }}>{user?.name || 'Passenger'}</h3>
            <span style={{ fontSize: '0.82rem', color: '#64748b', overflowWrap: 'anywhere' }}>{user?.phone || user?.email || 'Not provided'}</span>
          </div>
        </div>

        {/* Safety & Monitoring Settings */}
        <div className="card">
          <h3 className="card-title" style={{ fontSize: '0.95rem', marginBottom: '0.85rem' }}>Safety &amp; SOS Parameters</h3>
          
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span>SOS Countdown Timer</span>
              <strong>{sosCountdownDuration} seconds</strong>
            </label>
            <input
              type="range"
              min="3"
              max="10"
              value={sosCountdownDuration}
              onChange={(e) => setSosCountdownDuration(parseInt(e.target.value))}
              style={{ width: '100%', marginTop: '0.35rem' }}
            />
          </div>

          <div style={{ marginBottom: '0.25rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span>Corridor Geofence Radius</span>
              <strong>{corridorRadius} km (500m)</strong>
            </label>
            <input
              type="range"
              min="0.3"
              max="1.5"
              step="0.1"
              value={corridorRadius}
              onChange={(e) => setCorridorRadius(parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '0.35rem' }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
        {/* Options Menu */}
        <div className="card" style={{ padding: '0.5rem' }}>
          <button
            onClick={onOpenHandsFree}
            style={{ width: '100%', padding: '0.85rem 1rem', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', textAlign: 'left' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Sliders size={18} color="#2563eb" />
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Hands-Free &amp; Shake Settings</span>
            </div>
            <ChevronRight size={18} color="#94a3b8" />
          </button>

          <div style={{ height: '1px', backgroundColor: '#e2e8f0', margin: '0 0.5rem' }} />

          <button
            onClick={onOpenPrivacy}
            style={{ width: '100%', padding: '0.85rem 1rem', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', textAlign: 'left' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Lock size={18} color="#16a34a" />
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Privacy &amp; Data Security Policy</span>
            </div>
            <ChevronRight size={18} color="#94a3b8" />
          </button>
        </div>

        <button className="btn-large btn-danger" onClick={onLogout}>
          <LogOut size={18} /> Sign Out
        </button>
      </div>
    </div>
  );
};
