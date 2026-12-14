const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const defaultApiUrl = import.meta.env.PROD
  ? 'https://aptiiq-api-live.onrender.com/api'
  : 'http://localhost:3000/api';
const configuredLocalhostUrl = import.meta.env.PROD
  && /^https?:\/\/(localhost|127(?:\.\d{1,3}){3})(:\d+)?(?:\/|$)/i.test(configuredApiUrl || '');

// A local .env can be present during a production build; never ship localhost
// URLs into a deployed bundle, where they would point at each visitor's device.
export const API_BASE_URL = (configuredApiUrl && !configuredLocalhostUrl ? configuredApiUrl : defaultApiUrl)
  .replace(/\/$/, '');

/** Socket.IO is served by the same backend origin as the REST API. */
export const SOCKET_BASE_URL = new URL(API_BASE_URL).origin;

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  SUBJECTS: '/subjects',
  CHAPTERS: '/subjects/:id/chapters',
  LESSONS: '/chapters/:id/lessons',
  LESSON_DETAIL: '/lessons/:id',
  TEST: '/test',
  TEST_RESULTS: '/test/:id/results',
  LEADERBOARD: '/leaderboard',
  ANALYTICS: '/analytics',
  PROFILE: '/profile',
  ADMIN: '/admin',
} as const;

export const QUERY_KEYS = {
  SUBJECTS: 'subjects',
  CHAPTERS: 'chapters',
  LESSONS: 'lessons',
  DASHBOARD: 'dashboard',
  LEADERBOARD: 'leaderboard',
  ANALYTICS: 'analytics',
  PROFILE: 'profile',
  TEST: 'test',
  TOURNAMENTS: 'tournaments',
} as const;

export const MAX_VIOLATIONS = 3;
/** Default time limit for self-practice tests. */
export const DEFAULT_TEST_DURATION_MINUTES = 60;
export const MOCK_API_DELAY = 500;
export const LEADERBOARD_UPDATE_INTERVAL = 5000;
