import React, { useState } from 'react';
import { Shield, Mail, Lock, LogIn, User, Phone, UserPlus } from 'lucide-react';
import axios from 'axios';
import { getApiBaseUrl } from '../services/apiConfig';

interface LoginProps {
  onLoginSuccess: (user: any, token: string) => void;
  onSwitchToRegister?: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s()-]{7,20}$/;

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.85rem 0.85rem 0.85rem 2.5rem',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  fontSize: '0.95rem'
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  fontWeight: 600,
  color: '#334155',
  display: 'block',
  marginBottom: '0.35rem'
};

export const LoginScreen: React.FC<LoginProps> = ({ onLoginSuccess, onSwitchToRegister }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';

  const handleToggleMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError('');
    setPassword('');
    if (nextMode === 'register' && onSwitchToRegister) {
      onSwitchToRegister();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (isRegister) {
      const trimmedName = name.trim();
      const trimmedPhone = phone.trim();

      if (trimmedName.length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!EMAIL_PATTERN.test(trimmedEmail)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
        setError('Please enter a valid phone number.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }

      setLoading(true);
      setError('');

      try {
        const baseUrl = getApiBaseUrl();
        const res = await axios.post(`${baseUrl}/api/auth/register`, {
          name: trimmedName,
          email: trimmedEmail.toLowerCase(),
          phone: trimmedPhone,
          password
        });

        if (res.data?.token && res.data?.user) {
          onLoginSuccess(res.data.user, res.data.token);
        } else {
          setError('Invalid registration response from server.');
        }
      } catch (err: any) {
        if (err.response) {
          setError(err.response.data?.message || 'Unable to create account. Please check your details.');
        } else {
          setError('Unable to reach SafeHer AI server. Please verify the backend is running.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!trimmedEmail || !password) {
      setError('Please enter your email or phone and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const baseUrl = getApiBaseUrl();
      const res = await axios.post(`${baseUrl}/api/auth/login`, {
        email: trimmedEmail,
        password
      });

      if (res.data?.token && res.data?.user) {
        onLoginSuccess(res.data.user, res.data.token);
      } else {
        setError('Invalid authentication response from server.');
      }
    } catch (err: any) {
      if (err.response) {
        setError(err.response.data?.message || 'Invalid email/phone or password.');
      } else {
        setError('Unable to reach SafeHer AI server. Please verify the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      padding: '2rem 1.5rem',
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100%',
      justifyContent: 'center',
      overflowY: 'auto'
    }}>
      <div style={{ textAlign: 'center', marginBottom: isRegister ? '1.25rem' : '2rem' }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '16px',
          backgroundColor: '#eff6ff',
          color: '#2563eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1rem'
        }}>
          <Shield size={36} />
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>SafeHer AI</h2>
        <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>
          {isRegister
            ? 'Create your SafeHer AI Passenger Account'
            : "AI-Powered Women's Safety & Journey Monitoring"}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: isRegister ? '0.95rem' : '1.25rem' }}>
        {error && (
          <div style={{ backgroundColor: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem' }}>
            {error}
          </div>
        )}

        {isRegister && (
          <div>
            <label style={labelStyle}>Full Name</label>
            <div style={{ position: 'relative' }}>
              <User size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '16px' }} />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
                style={inputStyle}
              />
            </div>
          </div>
        )}

        <div>
          <label style={labelStyle}>
            {isRegister ? 'Email Address' : 'Email or Phone'}
          </label>
          <div style={{ position: 'relative' }}>
            <Mail size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '16px' }} />
            <input
              type={isRegister ? 'email' : 'text'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isRegister ? 'Enter your email address' : 'Enter email or phone'}
              autoComplete={isRegister ? 'email' : 'username'}
              required
              style={inputStyle}
            />
          </div>
        </div>

        {isRegister && (
          <div>
            <label style={labelStyle}>Phone Number (Optional)</label>
            <div style={{ position: 'relative' }}>
              <Phone size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '16px' }} />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                autoComplete="tel"
                style={inputStyle}
              />
            </div>
          </div>
        )}

        <div>
          <label style={labelStyle}>Password</label>
          <div style={{ position: 'relative' }}>
            <Lock size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '16px' }} />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? 'At least 6 characters' : '••••••••'}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              style={inputStyle}
            />
          </div>
        </div>

        <button type="submit" className="btn-large btn-primary" disabled={loading}>
          {loading
            ? (isRegister ? 'Creating Account...' : 'Authenticating...')
            : (isRegister ? <><UserPlus size={18} /> Create Account</> : <><LogIn size={18} /> Sign In</>)}
        </button>

        <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          </span>
          <button
            type="button"
            onClick={() => handleToggleMode(isRegister ? 'login' : 'register')}
            style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem' }}
          >
            {isRegister ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
};
