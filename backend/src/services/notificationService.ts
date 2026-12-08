import { prisma } from '../config/database.js';
import { io } from '../index.js';

export class NotificationService {
  async getNotifications(userId: string) {
    // Seed on first fetch if user has no notifications
    const count = await prisma.notification.count({ where: { userId } });
    if (count === 0) {
      await this.seedNotifications(userId);
    }

    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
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

  // Push a notification to a user (called from other services)
  async push(userId: string, notification: {
    title: string;
    message: string;
    type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ACHIEVEMENT';
    icon?: string;
  }) {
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
  }

  private async seedNotifications(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        currentStreak: true,
        userBadges: { include: { badge: true }, take: 1, orderBy: { earnedAt: 'desc' } },
      },
    });
    if (!user) return;

    const notifications: Array<{
      userId: string;
      title: string;
      message: string;
      type: any;
      icon: string;
      read: boolean;
      createdAt: Date;
    }> = [];

    if (user.role === 'TEACHER') {
      const recentSubmissions = await prisma.testSubmission.count({
        where: {
          test: { teacher: { id: userId } },
          submittedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      });
      if (recentSubmissions > 0) {
        notifications.push({
          userId, title: 'Test Submissions',
          message: `${recentSubmissions} student${recentSubmissions > 1 ? 's' : ''} submitted tests this week`,
          type: 'SUCCESS', icon: '📝', read: false,
          createdAt: new Date(Date.now() - 30 * 60 * 1000),
        });
      }
      notifications.push({
        userId, title: 'Welcome to AptiIQ',
        message: 'Create your first class and start teaching!',
        type: 'INFO', icon: '👋', read: true,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      });
    } else {
      if (user.currentStreak >= 7) {
        notifications.push({
          userId, title: 'Streak Milestone! 🔥',
          message: `You're on a ${user.currentStreak}-day streak! Keep it up!`,
          type: 'ACHIEVEMENT', icon: '🔥', read: false,
          createdAt: new Date(Date.now() - 10 * 60 * 1000),
        });
      }
      if (user.userBadges.length > 0) {
        const badge = user.userBadges[0].badge;
        notifications.push({
          userId, title: 'Badge Earned!',
          message: `You earned the "${badge.name}" badge`,
          type: 'ACHIEVEMENT', icon: badge.icon || '🏅', read: false,
          createdAt: new Date(Date.now() - 20 * 60 * 1000),
        });
      }
      const availableTests = await prisma.teacherTest.count({
        where: {
          class: { students: { some: { studentId: userId } } },
          status: 'ACTIVE',
        },
      });
      if (availableTests > 0) {
        notifications.push({
          userId, title: 'Tests Available',
          message: `${availableTests} test${availableTests > 1 ? 's are' : ' is'} available in your classes`,
          type: 'INFO', icon: '📋', read: false,
          createdAt: new Date(Date.now() - 45 * 60 * 1000),
        });
      }
      notifications.push({
        userId, title: 'Welcome to AptiIQ',
        message: 'Start learning and take your first test to earn badges!',
        type: 'INFO', icon: '👋', read: true,
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      });
    }

    if (notifications.length > 0) {
      await prisma.notification.createMany({ data: notifications });
    }
  }
}

export const notificationService = new NotificationService();
