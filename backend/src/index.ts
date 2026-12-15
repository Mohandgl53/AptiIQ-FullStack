import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import path from 'node:path';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { startKeepAlive } from './lib/keepAlive.js';
import { logger } from './config/logger.js';
import { isEmailConfigured } from './config/mailer.js';
import { UPLOADS_DIR_PATH } from './config/upload.js';
import { verifyAccessToken, type TokenPayload } from './utils/jwt.js';

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer.');
}
app.set('trust proxy', trustProxyHops);
const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
if (process.env.NODE_ENV !== 'production') {
  configuredOrigins.push('http://localhost:5173', 'http://127.0.0.1:5173');
}
const allowedOrigins = [...new Set(configuredOrigins)];
if (isProduction) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be configured in production.');
  if (!allowedOrigins.length) throw new Error('CORS_ORIGIN must contain the production frontend origin.');
  if (!process.env.UPLOADS_DIR || !path.isAbsolute(process.env.UPLOADS_DIR)) {
    throw new Error('UPLOADS_DIR must be an absolute path to persistent storage in production.');
  }
  if (!process.env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET.length < 32
    || !process.env.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET.length < 32) {
    throw new Error('Production JWT secrets must each contain at least 32 characters.');
  }
  if (!isEmailConfigured()) {
    logger.warn('SMTP is not configured; password-reset emails will not be delivered.');
  }
}
const checkOrigin = (origin: string | undefined, callback: (error: Error | null, allowed?: boolean) => void) => {
  // Allow non-browser clients (curl, health checks) with no Origin header.
  if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
  callback(new Error('Origin is not allowed by CORS'));
};

// Socket.io setup
export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: checkOrigin,
    credentials: true,
  },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (typeof token !== 'string' || !token) return next(new Error('Authentication required'));
  try {
    socket.data.user = verifyAccessToken(token);
    next();
  } catch {
    next(new Error('Invalid or expired access token'));
  }
});

io.on('connection', (socket) => {
  logger.info('Socket connected', { socketId: socket.id });
  const user = socket.data.user as TokenPayload;
  socket.join(`user:${user.userId}`);
  const disconnectAtExpiry = user.exp
    ? setTimeout(() => socket.disconnect(true), Math.max(0, user.exp * 1000 - Date.now()))
    : undefined;

  // Personal rooms are assigned from the verified token. Only public update
  // rooms may be requested by clients, never another user's private room.
  socket.on('join', (room: unknown) => {
    if (room === 'leaderboard:global') {
      socket.join(room);
      return;
    }
    if (typeof room === 'string' && /^tournament:[A-Za-z0-9_-]+$/.test(room)) {
      socket.join(room);
    }
  });

  socket.on('disconnect', () => {
    if (disconnectAtExpiry) clearTimeout(disconnectAtExpiry);
    logger.info('Socket disconnected', { socketId: socket.id });
  });
});

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow serving uploaded files
}));
app.use(cors({
  origin: checkOrigin,
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static(UPLOADS_DIR_PATH));

// Rate limiting
// Request logging
app.use((req, res, next) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });
  next();
});

// Routes
app.use('/api', generalLimiter, routes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    timestamp: new Date().toISOString(),
  });
});

// Start server
httpServer.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 API available at http://localhost:${PORT}/api`);
  console.log(`🏥 Health check at http://localhost:${PORT}/api/health`);
  console.log(`🔌 Socket.io ready`);
  // Keeps the free-tier host and database awake when deployed.
  startKeepAlive();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});
