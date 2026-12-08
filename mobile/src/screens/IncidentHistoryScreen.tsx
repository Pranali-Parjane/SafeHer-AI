import React, { useEffect, useState } from 'react';
import { Activity, Camera, Mic, ShieldAlert, CheckCircle, Lock, RefreshCw } from 'lucide-react';
import axios from 'axios';
import { getApiBaseUrl } from '../services/apiConfig';

export interface IncidentItem {
  _id: string;
  type: string;
  description: string;
  status: string;
  createdAt: string;
  riskLevel?: string;
  riskScore?: number;
  evidence?: { photoUrl?: string; audioUrl?: string };
}

interface IncidentHistoryProps {
  incidents?: IncidentItem[];
  onIncidentsChange?: (incidents: IncidentItem[]) => void;
}

export const IncidentHistoryScreen: React.FC<IncidentHistoryProps> = ({
  incidents: externalIncidents,
  onIncidentsChange
}) => {
  const [internalIncidents, setInternalIncidents] = useState<IncidentItem[]>([]);
  const incidents = externalIncidents ?? internalIncidents;

  const updateIncidents = (next: IncidentItem[]) => {
    if (onIncidentsChange) onIncidentsChange(next);
    else setInternalIncidents(next);
  };

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [evidenceNotice, setEvidenceNotice] = useState('');

  const fetchIncidents = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await axios.get<IncidentItem[]>(`${getApiBaseUrl()}/api/incidents`);
      updateIncidents(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        setErrorMsg(err?.response?.data?.message || 'Unable to load incident history. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  const handleCapturePhoto = () => {
    setEvidenceNotice('Photo evidence upload is not yet implemented: no camera capture or storage upload endpoint is connected.');
  };

  const handleToggleAudio = () => {
    setEvidenceNotice('Audio evidence recording and upload is not yet implemented: no media storage backend is connected.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Incident History</h2>
          <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Audit trail of safety alerts &amp; captured evidence</p>
        </div>
        <button
          onClick={fetchIncidents}
          disabled={loading}
          title="Refresh Incident History"
          style={{
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            padding: '0.45rem 0.65rem',
            cursor: 'pointer',
            color: '#475569',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            fontSize: '0.75rem',
            fontWeight: 600
          }}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Emergency Evidence Capture Control */}
      <div className="card" style={{ backgroundColor: '#fff7ed', border: '1px solid #fed7aa' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <ShieldAlert size={20} color="#ea580c" />
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#9a3412' }}>Discreet Evidence Capture</h3>
        </div>
        <p style={{ fontSize: '0.78rem', color: '#7c2d12', marginBottom: '0.85rem' }}>
          Evidence media capture and server upload are currently unavailable (incomplete feature: no storage backend configured).
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className="btn-large btn-secondary"
            onClick={handleCapturePhoto}
            style={{ fontSize: '0.8rem', padding: '0.6rem 0.85rem', opacity: 0.8, flex: '1 1 160px' }}
          >
            <Camera size={16} color="#ea580c" /> Take Photo (Unavailable)
          </button>

          <button
            className="btn-large btn-secondary"
            onClick={handleToggleAudio}
            style={{ fontSize: '0.8rem', padding: '0.6rem 0.85rem', opacity: 0.8, flex: '1 1 160px' }}
          >
            <Mic size={16} /> Record Audio (Unavailable)
          </button>
        </div>

        {evidenceNotice && (
          <p style={{ fontSize: '0.75rem', color: '#9a3412', marginTop: '0.65rem', marginBottom: 0, fontWeight: 600 }}>
            {evidenceNotice}
          </p>
        )}
      </div>

      {errorMsg && (
        <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '0.75rem', borderRadius: '10px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <span>{errorMsg}</span>
          <button
            onClick={fetchIncidents}
            style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem' }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Incident List */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b' }}>
          <RefreshCw size={24} color="#2563eb" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ fontSize: '0.85rem', margin: 0 }}>Loading incident history...</p>
        </div>
      ) : incidents.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b' }}>
          <Activity size={32} color="#cbd5e1" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ fontWeight: 700, color: '#334155', margin: '0 0 0.25rem' }}>No incidents recorded yet</p>
          <span style={{ fontSize: '0.8rem' }}>Safety alerts and resolved incident audits will appear here.</span>
        </div>
      ) : (
        <div className="responsive-cards-grid">
          {incidents.map((inc) => (
            <div key={inc._id} className="card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{inc.type}</h4>
                  <span
                    className={`badge-pill ${inc.status === 'Resolved' ? 'badge-green' : 'badge-red'}`}
                    style={{ fontSize: '0.68rem' }}
                  >
                    <CheckCircle size={12} /> {inc.status}
                  </span>
                </div>

                <p style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '0.5rem', lineHeight: 1.4 }}>
                  {inc.description}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.75rem', color: '#94a3b8' }}>
                <span>{inc.createdAt ? new Date(inc.createdAt).toLocaleString() : 'Recorded'}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#16a34a' }}>
                  <Lock size={12} /> Verified Record
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
