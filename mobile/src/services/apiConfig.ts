import axios from 'axios';

export const AUTH_TOKEN_STORAGE_KEY = 'safeher_auth_token';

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

export const getStoredAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setStoredAuthToken = (token: string): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota/access errors
  }
};

export const clearStoredAuthToken = (): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
};

const isBackendRequestUrl = (url?: string): boolean => {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const baseUrl = getApiBaseUrl();
    return url.startsWith(baseUrl);
  } catch {
    return false;
  }
};

export const configureAuthInterceptors = (onUnauthorized: () => void): (() => void) => {
  const reqId = axios.interceptors.request.use((config) => {
    if (isBackendRequestUrl(config.url)) {
      const token = getStoredAuthToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  });

  const resId = axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      const reqUrl = error?.config?.url as string | undefined;
      if (status === 401 && isBackendRequestUrl(reqUrl) && !reqUrl?.includes('/api/auth/login')) {
        clearStoredAuthToken();
        onUnauthorized();
      }
      return Promise.reject(error);
    }
  );

  return () => {
    axios.interceptors.request.eject(reqId);
    axios.interceptors.response.eject(resId);
  };
};
