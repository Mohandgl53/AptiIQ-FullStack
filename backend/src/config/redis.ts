import Redis from 'ioredis';
import { logger } from './logger.js';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null, // Don't throw on failed commands
  enableOfflineQueue: false,  // Don't queue commands when disconnected
  lazyConnect: true,          // Don't connect immediately on import
  retryStrategy: (times: number) => {
    if (times > 3) {
      logger.warn('Redis unavailable, running without cache');
      return null; // Stop retrying
    }
    return Math.min(times * 200, 2000);
  },
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info('Redis connected successfully');
});

redis.on('error', (error) => {
  // Log but don't crash — Redis is optional for auth/core features
  logger.warn('Redis unavailable (non-fatal)', { message: (error as Error).message });
});

redis.on('close', () => {
  logger.warn('Redis connection closed');
});

// Try to connect but don't block startup
redis.connect().catch(() => {
  logger.warn('Redis not available — caching disabled');
});

// Graceful shutdown
process.on('beforeExit', async () => {
  await redis.quit().catch(() => {});
});
