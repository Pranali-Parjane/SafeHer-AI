import React, { useState } from 'react';
import { Shield, Mail, Lock, LogIn } from 'lucide-react';
import axios from 'axios';

interface AuthorityLoginScreenProps {
  backendUrl: string;
  initialError?: string | null;
  onLoginSuccess: (user: any, token: string) => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.75rem 0.85rem 0.75rem 2.5rem',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  fontSize: '0.92rem',
  color: '#0f172a',
  backgroundColor: '#ffffff',
  outline: 'none'
};

export const AuthorityLoginScreen: React.FC<AuthorityLoginScreenProps> = ({
  backendUrl,
  initialError,
  onLoginSuccess
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(initialError || null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError('Please enter your authority email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await axios.post(`${backendUrl}/api/auth/login`, {
        email: trimmedEmail,
        password
      });

      const token = res.data?.token;
      const user = res.data?.user;

      if (!token || !user) {
        setError('Invalid authentication response from server.');
        return;
      }

      if (user.role !== 'authority') {
        setError('Access denied: an authority account is required for the SafeHer AI dashboard.');
        return;
      }

      onLoginSuccess(user, token);
    } catch (err: any) {
      if (err.response) {
        setError(err.response.data?.message || 'Invalid authority credentials.');
      } else {
        setError('Unable to reach SafeHer AI backend server.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0f172a',
      padding: '1.5rem'
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            backgroundColor: '#eff6ff',
            color: '#2563eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 0.9rem'
          }}>
            <Shield size={32} />
          </div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>SafeHer AI</h1>
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginTop: '0.35rem' }}>
            Authority Control Center Sign In
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {error && (
            <div style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              padding: '0.75rem 0.9rem',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600
            }}>
              {error}
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
              Authority Email
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={17} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter authority email"
                autoComplete="email"
                required
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={17} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                style={inputStyle}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center', padding: '0.75rem 1rem', fontSize: '0.92rem', marginTop: '0.25rem' }}
          >
            {loading ? 'Signing in...' : <><LogIn size={16} /> Sign In to Control Center</>}
          </button>

          <p style={{ textAlign: 'center', fontSize: '0.78rem', color: '#64748b', marginTop: '0.25rem' }}>
            Authorized personnel only. Authority accounts are provisioned by administrators.
          </p>
        </form>
      </div>
    </div>
  );
};

