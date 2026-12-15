import { CronJob } from 'cron';
import { logger } from '../config/logger.js';

// Keeps the free-tier deployment awake from inside the process, following the
// same idea as the IMESSAGE project: a cron job that requests the API's own
// health endpoint before the host's idle timer expires.
//
// - Render sleeps a free web service after ~15 idle minutes.
// - Neon suspends free compute after ~5 idle minutes.
// A `GET /api/health` runs a database query, so one ping warms both.
//
// The URL comes from Render's RENDER_EXTERNAL_URL (set automatically) or an
// explicit KEEP_ALIVE_URL. The interval defaults to 4 minutes and can be tuned
// with KEEP_ALIVE_MINUTES (1-14).
const MIN_INTERVAL_MINUTES = 1;
const MAX_INTERVAL_MINUTES = 14;

export function startKeepAlive(): CronJob | null {
  const baseUrl = process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL;
  if (!baseUrl) {
    return null;
  }

  const requested = Number(process.env.KEEP_ALIVE_MINUTES ?? 4);
  const minutes = Number.isFinite(requested)
    ? Math.min(MAX_INTERVAL_MINUTES, Math.max(MIN_INTERVAL_MINUTES, Math.round(requested)))
    : 4;

  const healthUrl = `${baseUrl.replace(/\/+$/, '')}/api/health`;

  const job = new CronJob(`*/${minutes} * * * *`, async () => {
    try {
      const response = await fetch(healthUrl, { signal: AbortSignal.timeout(30_000) });
      logger.debug('Keep-alive ping', { url: healthUrl, status: response.status });
    } catch (error) {
      logger.warn('Keep-alive ping failed', { url: healthUrl, message: (error as Error).message });
    }
  });

  job.start();
  logger.info('Keep-alive cron started', { url: healthUrl, everyMinutes: minutes });
  return job;
}
