import React, { useState } from 'react';
import { ShieldAlert, Navigation, Phone, Share2, CheckCircle2, AlertOctagon, X, MapPin, Building2, ExternalLink } from 'lucide-react';
import { EmergencySessionData } from '../services/emergencyService';

interface EmergencyOverlayProps {
  session: EmergencySessionData | null;
  onResolve: () => void;
  onChangeCategory?: (category: string) => void;
  onNavigate?: () => void;
}

export const EmergencyOverlay: React.FC<EmergencyOverlayProps> = ({
  session,
  onResolve,
  onChangeCategory,
  onNavigate
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCallConfirmModal, setShowCallConfirmModal] = useState(false);
  const [emergencyPhone, setEmergencyPhone] = useState('112'); // Configurable national emergency number

  if (!session || session.emergencyStatus === 'RESOLVED') return null;

  const safeLoc = session.safeLocation;
  const isPolice = safeLoc.category === 'Police Station';
  const currentLat = session.currentLocation?.latitude;
  const currentLng = session.currentLocation?.longitude;
  const hasShareCoordinates =
    typeof currentLat === 'number' &&
    typeof currentLng === 'number' &&
    !Number.isNaN(currentLat) &&
    !Number.isNaN(currentLng);
  const shareMapsUrl = hasShareCoordinates
    ? `https://maps.google.com/?q=${currentLat},${currentLng}`
    : null;

  const handleShareLink = () => {
    if (shareMapsUrl) {
      const linkText = `EMERGENCY ALERT (${session.emergencyId}): Live GPS location: ${shareMapsUrl}`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(linkText).catch(() => {});
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 4000);
    } else {
      setCopiedLink(false);
    }
    setShowShareModal(true);
  };

  const handleCallPolice = () => {
    setShowCallConfirmModal(true);
  };

  const executeCall = () => {
    setShowCallConfirmModal(false);
    window.location.href = `tel:${emergencyPhone}`;
  };

  const handleOpenExternalNavigation = () => {
    const origin = `${session.currentLocation.latitude},${session.currentLocation.longitude}`;
    const destination = `${safeLoc.latitude},${safeLoc.longitude}`;
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
    window.open(mapsUrl, '_blank');
    if (onNavigate) onNavigate();
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        boxShadow: '0 8px 24px rgba(220,38,38,0.18)',
        border: '2px solid #ef4444',
        overflow: 'hidden'
      }}
    >
      {/* Top Emergency Active Header */}
      <div 
        style={{
          backgroundColor: '#dc2626',
          color: '#ffffff',
          padding: '0.65rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldAlert size={22} style={{ animation: 'pulse 1s infinite' }} />
          <div>
            <span style={{ fontWeight: 900, fontSize: '0.85rem', letterSpacing: '0.5px' }}>EMERGENCY MODE ACTIVE</span>
            <span style={{ fontSize: '0.7rem', display: 'block', opacity: 0.9 }}>ID: {session.emergencyId}</span>
          </div>
        </div>

        <button 
          onClick={onResolve}
          style={{
            backgroundColor: 'rgba(255,255,255,0.2)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '9999px',
            padding: '0.3rem 0.65rem',
            fontSize: '0.72rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.2rem'
          }}
        >
          <X size={14} /> Resolve
        </button>
      </div>

      {/* Main Safe Location Card Content */}
      <div style={{ padding: '1rem' }}>
        {/* Category Priority Tabs */}
        <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.75rem', overflowX: 'auto' }}>
          <button
            onClick={() => onChangeCategory && onChangeCategory('Police Station')}
            style={{
              backgroundColor: isPolice ? '#eff6ff' : '#f8fafc',
              color: isPolice ? '#1d4ed8' : '#64748b',
              border: `1px solid ${isPolice ? '#bfdbfe' : '#e2e8f0'}`,
              borderRadius: '9999px',
              padding: '0.3rem 0.65rem',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            🚔 Police Station (Primary)
          </button>
          <button
            onClick={() => onChangeCategory && onChangeCategory('Hospital')}
            style={{
              backgroundColor: safeLoc.category === 'Hospital' ? '#eff6ff' : '#f8fafc',
              color: safeLoc.category === 'Hospital' ? '#1d4ed8' : '#64748b',
              border: `1px solid ${safeLoc.category === 'Hospital' ? '#bfdbfe' : '#e2e8f0'}`,
              borderRadius: '9999px',
              padding: '0.3rem 0.65rem',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            🏥 Hospital
          </button>
          <button
            onClick={() => onChangeCategory && onChangeCategory('Fire Station')}
            style={{
              backgroundColor: safeLoc.category === 'Fire Station' ? '#eff6ff' : '#f8fafc',
              color: safeLoc.category === 'Fire Station' ? '#1d4ed8' : '#64748b',
              border: `1px solid ${safeLoc.category === 'Fire Station' ? '#bfdbfe' : '#e2e8f0'}`,
              borderRadius: '9999px',
              padding: '0.3rem 0.65rem',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            🚒 Fire Station
          </button>
        </div>

        {/* Selected Safe Location Highlight */}
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '0.85rem', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.35rem' }}>
            <div>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase' }}>
                Recommended Emergency Location
              </span>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: '0.1rem 0' }}>
                {isPolice ? '🚔' : safeLoc.category === 'Hospital' ? '🏥' : '🏢'} {safeLoc.name}
              </h4>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#2563eb' }}>
                {session.routeDistanceKm} km
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#16a34a' }}>
                ETA ~{session.estimatedDurationMinutes} min
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <MapPin size={14} color="#64748b" /> {safeLoc.address}
          </div>

          {!isPolice && (
            <div style={{ fontSize: '0.7rem', color: '#d97706', backgroundColor: '#fef3c7', padding: '0.25rem 0.5rem', borderRadius: '6px', marginTop: '0.35rem' }}>
              ⚠️ Police station not found nearby — showing nearest verified emergency location.
            </div>
          )}

          <div style={{ fontSize: '0.7rem', color: '#64748b', fontStyle: 'italic', marginTop: '0.35rem' }}>
            "Nearest verified safe location automatically calculated from your current GPS position."
          </div>
        </div>

        {/* Live Sharing Status Pill */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '0.5rem 0.75rem', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#16a34a', animation: 'pulse 1s infinite' }} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#15803d' }}>
              Live GPS Location Sharing Active
            </span>
          </div>
          <span style={{ fontSize: '0.7rem', color: '#16a34a', fontWeight: 700 }}>
            Authority & Contacts Syncing
          </span>
        </div>

        {/* Action Buttons Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <button
            onClick={handleOpenExternalNavigation}
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              padding: '0.65rem 0.5rem',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem'
            }}
          >
            <Navigation size={16} /> Navigate There
          </button>

          <button
            onClick={handleShareLink}
            style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              padding: '0.65rem 0.5rem',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem'
            }}
          >
            <Share2 size={16} /> Share Location
          </button>

          <button
            onClick={handleCallPolice}
            style={{
              backgroundColor: '#dc2626',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              padding: '0.65rem 0.5rem',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              gridColumn: 'span 2'
            }}
          >
            <Phone size={16} /> Call Police ({emergencyPhone})
          </button>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="modal-overlay" style={{ zIndex: 110 }}>
          <div className="modal-card">
            <div style={{ width: 48, height: 48, borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem' }}>
              <Share2 size={24} />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.35rem' }}>Live Emergency Location</h3>
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '1rem', lineHeight: 1.4 }}>
              {shareMapsUrl
                ? 'Share this Google Maps GPS location link with your trusted contacts.'
                : 'Live GPS coordinates are not available yet. Enable location permissions to generate a shareable location link.'}
            </p>

            {shareMapsUrl ? (
              <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '10px', fontSize: '0.75rem', fontFamily: 'monospace', wordBreak: 'break-all', border: '1px solid #cbd5e1', marginBottom: '1rem' }}>
                {shareMapsUrl}
              </div>
            ) : (
              <div style={{ backgroundColor: '#fef2f2', color: '#991b1b', padding: '0.75rem', borderRadius: '10px', fontSize: '0.78rem', border: '1px solid #fecaca', marginBottom: '1rem' }}>
                Live GPS coordinates are currently unavailable for sharing.
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className="btn-large btn-primary"
                onClick={() => setShowShareModal(false)}
              >
                {shareMapsUrl && copiedLink ? '✓ Location Link Copied!' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Call Confirmation Modal */}
      {showCallConfirmModal && (
        <div className="modal-overlay" style={{ zIndex: 110 }}>
          <div className="modal-card">
            <div style={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: '#fef2f2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem' }}>
              <Phone size={28} />
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.35rem' }}>Call National Police Emergency?</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
              Placing immediate call to <strong>{emergencyPhone} (Police Dispatch)</strong>.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <button className="btn-large btn-danger" onClick={executeCall}>
                📞 Confirm Call ({emergencyPhone})
              </button>
              <button className="btn-large btn-secondary" onClick={() => setShowCallConfirmModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
