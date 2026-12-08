import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3001'
];

const INSECURE_JWT_VALUES = new Set([
  'women_safety_super_secret_jwt_key_2026',
  'replace_with_strong_random_secret',
  'replace-with-at-least-32-character-random-secret',
  'secret',
  'changeme',
  'dev_secret'
]);

export const MIN_JWT_SECRET_LENGTH = 32;

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

function parseAllowedOrigins(rawOrigins: string | undefined, isProduction: boolean): string[] {
  if (rawOrigins === undefined) {
    return isProduction ? [] : [...DEFAULT_DEV_ORIGINS];
  }

  return rawOrigins
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
}

const nodeEnv = (process.env.NODE_ENV || 'development').trim();
const isProduction = nodeEnv === 'production';

export const config = {
  nodeEnv,
  isProduction,
  port: process.env.PORT || 5000,
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  mlServiceUrl: (process.env.ML_SERVICE_URL ?? (isProduction ? '' : 'http://127.0.0.1:8000')).trim().replace(/\/+$/, ''),
  mapApiKey: (process.env.GOOGLE_MAPS_API_KEY || process.env.MAP_API_KEY || '').trim(),
  allowedOrigins: parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS, isProduction)
};

export function getJwtSecret(): string {
  const secret = config.jwtSecret;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  if (
    secret.length < MIN_JWT_SECRET_LENGTH ||
    INSECURE_JWT_VALUES.has(secret.toLowerCase()) ||
    secret.toLowerCase().startsWith('replace_with') ||
    secret.toLowerCase().startsWith('replace-with')
  ) {
    throw new Error(`JWT_SECRET is too weak or uses a placeholder value. Provide a random secret of at least ${MIN_JWT_SECRET_LENGTH} characters.`);
  }
  return secret;
}

export function isOriginAllowed(origin?: string): boolean {
  if (!origin) {
    return true;
  }
  const normalized = normalizeOrigin(origin);
  return config.allowedOrigins.includes(normalized);
}

export function validateBackendRuntimeConfig(): void {
  getJwtSecret();

  if (!config.mongoUri) {
    throw new Error('MONGODB_URI environment variable is required to start SafeHer AI backend.');
  }

  if (config.isProduction && config.allowedOrigins.length === 0) {
    console.warn('[CONFIG WARNING] CORS_ALLOWED_ORIGINS is empty in production; browser cross-origin requests will be rejected.');
  }
}
