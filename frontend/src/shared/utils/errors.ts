import { isAxiosError } from 'axios';

interface ApiErrorBody {
  error?: unknown;
  message?: unknown;
  code?: unknown;
}

/**
 * Extracts a machine-readable error code (e.g. GOOGLE_ACCOUNT_NOT_FOUND)
 * from an unknown thrown value, when the API provides one.
 */
export function getApiErrorCode(error: unknown): string | undefined {
  if (isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined;
    if (typeof body?.code === 'string' && body.code.trim()) return body.code;
  }
  return undefined;
}

export function isTimeoutError(error: unknown): boolean {
  return isAxiosError(error) && (error.code === 'ECONNABORTED' || /timeout/i.test(error.message || ''));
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
    if (isTimeoutError(error)) {
      return 'The server took too long to respond. It may be waking up - please try again in a moment.';
    }
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
