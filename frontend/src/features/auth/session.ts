import { API_BASE_URL } from '../../shared/constants';

export const AUTH_SESSION_DURATION_MS = 4 * 60 * 60 * 1000;

export const ACCESS_TOKEN_KEY = 'aptiqAccessToken';
export const REFRESH_TOKEN_KEY = 'aptiqRefreshToken';
export const SESSION_EXPIRY_KEY = 'aptiqSessionExpiresAt';

let refreshInFlight: Promise<string | null> | null = null;

export function startAuthSession(accessToken: string, refreshToken: string): number {
  const expiresAt = Date.now() + AUTH_SESSION_DURATION_MS;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  localStorage.setItem(SESSION_EXPIRY_KEY, String(expiresAt));
  return expiresAt;
}

export function storeAccessToken(accessToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
}

/** Refresh once for concurrent requests that reach an expired access token together. */
export async function refreshAuthAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken || isAuthSessionExpired()) return null;

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!response.ok) return null;

        const result = await response.json() as { data?: { accessToken?: string } };
        const nextAccessToken = result.data?.accessToken;
        // A logout or new sign-in may have happened while refresh was in flight.
        if (!nextAccessToken || getRefreshToken() !== refreshToken || isAuthSessionExpired()) return null;
        storeAccessToken(nextAccessToken);
        return nextAccessToken;
      } catch {
        return null;
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

/** Return a usable short-lived access token for connections outside apiClient. */
export async function getValidAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken || isAuthSessionExpired()) return null;

  const accessToken = getAccessToken();
  if (accessToken) {
    try {
      const payloadPart = accessToken.split('.')[1];
      if (payloadPart) {
        const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as { exp?: number };
        if (typeof payload.exp === 'number' && payload.exp > Date.now() / 1000 + 30) {
          return accessToken;
        }
      }
    } catch {
      // A malformed or expired access token is replaced using the refresh token.
    }
  }

  return refreshAuthAccessToken();
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function storeSessionExpiry(expiresAt: number): void {
  localStorage.setItem(SESSION_EXPIRY_KEY, String(expiresAt));
}

export function getSessionExpiresAt(): number | null {
  const storedExpiry = localStorage.getItem(SESSION_EXPIRY_KEY);
  if (!storedExpiry) return null;
  const expiresAt = Number(storedExpiry);
  return Number.isFinite(expiresAt) ? expiresAt : null;
}

export function isAuthSessionExpired(): boolean {
  const expiresAt = getSessionExpiresAt();
  return expiresAt === null || Date.now() >= expiresAt;
}

export function clearAuthSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(SESSION_EXPIRY_KEY);
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('refreshToken');
  sessionStorage.removeItem('sessionExpiresAt');
  sessionStorage.removeItem('auth-session-storage');
}

export function clearLegacyPersistentAuth(): void {
  // Remove older token keys and state from before timed sessions were introduced.
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('auth-storage');
  localStorage.removeItem('auth-session-storage');
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('refreshToken');
  sessionStorage.removeItem('sessionExpiresAt');
  sessionStorage.removeItem('auth-session-storage');
}
