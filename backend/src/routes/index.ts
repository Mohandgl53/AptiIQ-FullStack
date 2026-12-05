import { Router } from 'express';
import authRoutes from './auth.js';
import testRoutes from './test.js';
import learningRoutes from './learning.js';
import teacherRoutes from './teacher.js';
import studentRoutes from './student.js';
import profileRoutes from './profile.js';
import leaderboardRoutes from './leaderboard.js';
import analyticsRoutes from './analytics.js';
import adminRoutes from './admin.js';
import notificationRoutes from './notifications.js';
import tournamentRoutes from './tournaments.js';
import uploadRoutes from './upload.js';
import { prisma } from '../config/database.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/tests', testRoutes);
router.use('/learning', learningRoutes);
router.use('/teacher', teacherRoutes);
router.use('/student', studentRoutes);
router.use('/profile', profileRoutes);
router.use('/leaderboard', leaderboardRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);
router.use('/tournaments', tournamentRoutes);
router.use('/upload', uploadRoutes);

// Health check
router.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', dependencies: { database: 'ok' }, timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'unavailable', dependencies: { database: 'unavailable' }, timestamp: new Date().toISOString() });
  }
});

export default router;
