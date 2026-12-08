import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';

const isProduction = process.env.NODE_ENV === 'production';

function resolveSecret(name: string, developmentFallback: string): string {
  const value = process.env[name];
  if (isProduction) {
    if (!value || value.length < 32) {
      throw new Error(`${name} must be set to at least 32 characters in production.`);
    }
    return value;
  }
  return value || developmentFallback;
}

const ACCESS_TOKEN_SECRET = resolveSecret('JWT_ACCESS_SECRET', 'dev-access-secret');
const REFRESH_TOKEN_SECRET = resolveSecret('JWT_REFRESH_SECRET', 'dev-refresh-secret');
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  exp?: number;
  iat?: number;
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY,
    issuer: 'aptiq-api',
    audience: 'aptiq-client',
  });
}

export function generateRefreshToken(): string {
  return randomBytes(64).toString('hex');
}

export function verifyAccessToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, ACCESS_TOKEN_SECRET, {
      issuer: 'aptiq-api',
      audience: 'aptiq-client',
    }) as TokenPayload;
  } catch (error) {
    throw new Error('Invalid or expired access token');
  }
}

export function getRefreshTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 7);
  return expiry;
}
