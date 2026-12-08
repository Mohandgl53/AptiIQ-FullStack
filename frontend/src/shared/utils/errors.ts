import { isAxiosError } from 'axios';

interface ApiErrorBody {
  error?: unknown;
  message?: unknown;
}

/**
 * Extracts a human-readable message from an unknown thrown value, preferring
 * the `error` field returned by the AptiIQ API.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined;
    if (typeof body?.error === 'string' && body.error.trim()) return body.error;
    if (typeof body?.message === 'string' && body.message.trim()) return body.message;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
