import { io } from '../index.js';
import { logger } from '../config/logger.js';

/**
 * Socket.io service for real-time events
 * Centralized place for all socket emissions
 */

export const socketService = {
  /**
   * Emit a new notification to a specific user
   */
  emitNotification: (userId: string, notification: any) => {
    try {
      io.to(`user:${userId}`).emit('notification:new', notification);
      logger.info('Notification emitted', { userId, notificationId: notification.id });
    } catch (error) {
      logger.error('Failed to emit notification', { userId, error });
    }
  },

  /**
   * Emit notification count update to a specific user
   */
  emitNotificationCount: (userId: string, unreadCount: number) => {
    try {
      io.to(`user:${userId}`).emit('notification:count', { unreadCount });
      logger.info('Notification count emitted', { userId, unreadCount });
    } catch (error) {
      logger.error('Failed to emit notification count', { userId, error });
    }
  },

  /**
   * Emit leaderboard update for a tournament
   */
  emitLeaderboardUpdate: (tournamentId: string, leaderboard: any[]) => {
    try {
      io.to(`tournament:${tournamentId}`).emit('leaderboard:update', leaderboard);
      logger.info('Leaderboard update emitted', { tournamentId, entries: leaderboard.length });
    } catch (error) {
      logger.error('Failed to emit leaderboard update', { tournamentId, error });
    }
  },

  /**
   * Emit global leaderboard update
   */
  emitGlobalLeaderboardUpdate: (leaderboard: any[]) => {
    try {
      io.to('leaderboard:global').emit('leaderboard:global', leaderboard);
      logger.info('Global leaderboard update emitted', { entries: leaderboard.length });
    } catch (error) {
      logger.error('Failed to emit global leaderboard update', { error });
    }
  },

  /**
   * Emit new test submission to teacher
   */
  emitTestSubmission: (teacherId: string, submission: any) => {
    try {
      io.to(`user:${teacherId}`).emit('test:submission', submission);
      logger.info('Test submission emitted', { teacherId, submissionId: submission.id });
    } catch (error) {
      logger.error('Failed to emit test submission', { teacherId, error });
    }
  },

  /**
   * Emit test graded notification to student
   */
  emitTestGraded: (studentId: string, result: any) => {
    try {
      io.to(`user:${studentId}`).emit('test:graded', result);
      logger.info('Test graded emitted', { studentId, resultId: result.id });
    } catch (error) {
      logger.error('Failed to emit test graded', { studentId, error });
    }
  },

  /**
   * Emit tournament registration update
   */
  emitTournamentUpdate: (tournamentId: string, data: any) => {
    try {
      io.to(`tournament:${tournamentId}`).emit('tournament:update', data);
      logger.info('Tournament update emitted', { tournamentId });
    } catch (error) {
      logger.error('Failed to emit tournament update', { tournamentId, error });
    }
  },
};
