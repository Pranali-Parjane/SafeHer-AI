export const AUTHORITY_TOKEN_STORAGE_KEY = 'safeher_authority_token';

const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const rawSocketUrl = (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '');

function resolveDevelopmentBackendUrl(): string {
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    return `http://${window.location.hostname}:5000`;
  }
  return 'http://localhost:5000';
}

export const getBackendConfigError = (): string | null => {
  if (rawApiBaseUrl) {
    return null;
  }
  if (import.meta.env.DEV) {
    return null;
  }
  return 'SafeHer AI backend URL is not configured. Set VITE_API_BASE_URL for production builds.';
};

export const getApiBaseUrl = (): string => {
  if (rawApiBaseUrl) {
    return rawApiBaseUrl;
  }
  if (import.meta.env.DEV) {
    return resolveDevelopmentBackendUrl();
  }
  throw new Error('SafeHer AI API URL is not configured (missing VITE_API_BASE_URL).');
};

export const getSocketUrl = (): string => {
  if (rawSocketUrl) {
    return rawSocketUrl;
  }
  return getApiBaseUrl();
};

