import React from 'react';
import { Cpu, CheckCircle, Activity } from 'lucide-react';

interface MLTelemetryProps {
  selectedIncident?: any;
  activeJourneys?: any[];
}

export const MLTelemetryPanel: React.FC<MLTelemetryProps> = ({ selectedIncident, activeJourneys = [] }) => {
  const journeyWithTelemetry = activeJourneys.find((j) => j.mlFeatures);
  const sourceRecord = selectedIncident || journeyWithTelemetry;

  const features = sourceRecord?.mlBreakdown?.features || sourceRecord?.mlFeatures || null;
  const riskScore = sourceRecord?.mlBreakdown?.riskScore ?? sourceRecord?.riskScore ?? null;
  const status =
    sourceRecord?.mlBreakdown?.anomalyStatus ||
    sourceRecord?.isolationForestStatus ||
    sourceRecord?.isolationForestPrediction ||
    (typeof riskScore === 'number' ? (riskScore >= 61 ? 'ANOMALY' : 'NORMAL') : null);

  const riskLevel =
    sourceRecord?.riskLevel ||
    sourceRecord?.safetyStatus ||
    (typeof riskScore === 'number'
      ? riskScore > 80
        ? 'CRITICAL'
        : riskScore > 60
        ? 'HIGH'
        : riskScore > 30
        ? 'MODERATE'
        : 'LOW'
      : null);

  return (
    <div className="card">
      <div className="card-header">
        <h3><Cpu size={18} style={{ display: 'inline', marginRight: '6px', color: '#2563eb' }} /> ML Anomaly Telemetry</h3>
        <span className={`badge ${status === 'ANOMALY' ? 'badge-critical' : 'badge-low'}`} style={{ fontSize: '0.8rem' }}>
          {features ? 'Isolation Forest Active' : 'Awaiting Telemetry'}
        </span>
      </div>

      <div style={{ padding: '1.25rem' }}>
        {!features ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b' }}>
            <Activity size={32} color="#cbd5e1" style={{ margin: '0 auto 0.75rem' }} />
            <p style={{ fontWeight: 700, color: '#334155', margin: '0 0 0.35rem' }}>
              No ML telemetry available yet
            </p>
            <p style={{ fontSize: '0.82rem', margin: 0, lineHeight: 1.5 }}>
              Real-time 6-feature vectors and Isolation Forest predictions will appear here once an active journey or emergency sends GPS telemetry.
            </p>
          </div>
        ) : (
          <>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
              Real-time 6-feature vector ingested into Python Scikit-Learn Isolation Forest model:
            </p>

            <div className="ml-box">
              <div>Distance from route: <strong>{features.distance_from_route_m} m</strong> {features.distance_from_route_m > 500 ? '(Breached 0.5km Corridor)' : ''}</div>
              <div>Speed: <strong>{features.speed_kmh} km/h</strong></div>
              <div>Stop duration: <strong>{features.stop_duration_min} min</strong></div>
              <div>Direction change: <strong>{features.direction_change_deg}°</strong></div>
              <div>Journey delay: <strong>{features.journey_delay_min} min</strong></div>
              <div>Distance to destination: <strong>{features.distance_to_destination_km} km</strong></div>
              <br />
              <div>Isolation Forest: <span style={{ color: status === 'ANOMALY' ? '#f87171' : '#4ade80', fontWeight: 'bold' }}>{status || 'N/A'}</span></div>
              <div>Calculated Risk Score: <strong style={{ color: (riskScore ?? 0) >= 60 ? '#f87171' : '#4ade80', fontSize: '1.1rem' }}>{riskScore !== null ? `${riskScore} / 100` : 'N/A'}</strong></div>
              <div>Risk Level: <strong style={{ color: (riskScore ?? 0) >= 60 ? '#f87171' : '#4ade80' }}>{riskLevel || 'LOW'}</strong></div>
            </div>

            <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Staged Escalation Status:</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: (riskScore ?? 0) >= 60 ? '#dc2626' : '#16a34a', fontSize: '0.85rem', fontWeight: 600 }}>
                <CheckCircle size={16} /> {(riskScore ?? 0) >= 80
                  ? 'Stage 3 — High-Risk Anomaly Escalated to Authority Desk'
                  : (riskScore ?? 0) >= 60
                  ? 'Stage 2 — Persistent Deviation / Anomaly Monitoring'
                  : (riskScore ?? 0) >= 45
                  ? 'Stage 1 — Minor Corridor Deviation Detected'
                  : 'Normal — Journey Within Expected Corridor'}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
