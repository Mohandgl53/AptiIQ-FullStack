import { prisma } from '../config/database.js';
import { io } from '../index.js';
import { normalizeNotificationPreferences, type NotificationCategory } from './notificationPreferences.js';

export class NotificationService {
  async getNotifications(userId: string) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        icon: true,
        read: true,
        createdAt: true,
      },
    }).then(rows => rows.map(n => ({
      ...n,
      type: n.type.toLowerCase() as 'info' | 'success' | 'warning' | 'achievement',
      createdAt: n.createdAt.toISOString(),
    })));
  }

  async markRead(userId: string, notificationId: string) {
    await prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { read: true },
    });
  }

  async markAllRead(userId: string) {
    await prisma.notification.updateMany({
      where: { userId },
      data: { read: true },
    });
  }

  async deleteNotification(userId: string, notificationId: string) {
    await prisma.notification.deleteMany({
      where: { id: notificationId, userId },
    });
  }

  async deleteAll(userId: string) {
    await prisma.notification.deleteMany({ where: { userId } });
  }

  // Push a notification to a user (called from other services).
  // Suppressed entirely (no DB row, no socket event) when the user has
  // turned off this category in their notification preferences.
  async push(userId: string, notification: {
    title: string;
    message: string;
    type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ACHIEVEMENT';
    icon?: string;
    category?: NotificationCategory;
  }) {
    const category = notification.category ?? (notification.type === 'ACHIEVEMENT' ? 'achievements' : 'general');
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { notificationPreferences: true },
    });
    if (user && !normalizeNotificationPreferences(user.notificationPreferences)[category]) {
      return;
    }

    const created = await prisma.notification.create({
      data: {
        userId,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        icon: notification.icon || '🔔',
      },
    });

    // Emit real-time notification to the user's socket room
    io.to(`user:${userId}`).emit('notification:new', {
      id: created.id,
      title: created.title,
      message: created.message,
      type: created.type.toLowerCase(),
      icon: created.icon,
      read: false,
      createdAt: created.createdAt.toISOString(),
    });

    const unreadCount = await prisma.notification.count({
      where: { userId, read: false },
    });
    io.to(`user:${userId}`).emit('notification:count', { unreadCount });
  }

}

export const notificationService = new NotificationService();
