import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { User } from '../../../shared/types';
import { API_BASE_URL } from '../../../shared/constants';
import { AUTH_SESSION_DURATION_MS, clearAuthSession, clearLegacyPersistentAuth, getRefreshToken, getSessionExpiresAt, storeSessionExpiry } from '../session';

if (typeof window !== 'undefined') clearLegacyPersistentAuth();

let sessionExpiryTimer: ReturnType<typeof setTimeout> | undefined;

const clearSessionExpiryTimer = () => {
  if (sessionExpiryTimer) clearTimeout(sessionExpiryTimer);
  sessionExpiryTimer = undefined;
};

const scheduleSessionExpiry = (expiresAt: number) => {
  clearSessionExpiryTimer();
  sessionExpiryTimer = setTimeout(() => {
    if (Date.now() >= expiresAt) {
      useAuthStore.getState().logout();
      return;
    }
    scheduleSessionExpiry(expiresAt);
  }, Math.max(0, Math.min(expiresAt - Date.now(), AUTH_SESSION_DURATION_MS)));
};

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  sessionExpiresAt: number | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      sessionExpiresAt: null,
      setUser: (user) => {
        if (!user) {
          clearSessionExpiryTimer();
          clearAuthSession();
          set({ user: null, isAuthenticated: false, sessionExpiresAt: null });
          return;
        }

        const current = get();
        const storedExpiry = getSessionExpiresAt();
        const expiresAt = current.user?.id === user.id && current.sessionExpiresAt
          ? current.sessionExpiresAt
          : storedExpiry && storedExpiry > Date.now()
            ? storedExpiry
            : Date.now() + AUTH_SESSION_DURATION_MS;
        storeSessionExpiry(expiresAt);
        scheduleSessionExpiry(expiresAt);
        set({ user, isAuthenticated: true, sessionExpiresAt: expiresAt });
      },
      logout: () => {
        clearSessionExpiryTimer();
        const refreshToken = getRefreshToken();
        if (refreshToken) {
          // Fire-and-forget — don't block UI on this
          fetch(`${API_BASE_URL}/auth/logout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          }).catch(() => {/* ignore network errors on logout */});
        }
        clearAuthSession();
        set({ user: null, isAuthenticated: false, sessionExpiresAt: null });
      },
    }),
    {
      name: 'auth-timed-storage',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (!state?.isAuthenticated) return;
        const expiresAt = state.sessionExpiresAt;
        if (!expiresAt || expiresAt <= Date.now() || !getRefreshToken()) {
          state.logout();
          return;
        }
        scheduleSessionExpiry(expiresAt);
      },
    }
  )
);
