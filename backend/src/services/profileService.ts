import { prisma } from '../config/database.js';
import { comparePassword, hashPassword, validatePasswordStrength } from '../utils/bcrypt.js';
import { AuthenticationError, ValidationError, NotFoundError } from '../utils/errors.js';
import { logger } from '../config/logger.js';

interface UpdateProfileData {
  name?: string;
  college?: string;
  linkedinUrl?: string;
  timezone?: string;
  profilePictureUrl?: string;
}

export class ProfileService {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userBadges: {
          include: { badge: true },
          orderBy: { earnedAt: 'desc' },
        },
        _count: {
          select: {
            tests: { where: { status: 'COMPLETED' } },
            lessonProgress: { where: { completed: true } },
          },
        },
      },
    });

    if (!user) throw new NotFoundError('User');

    const badges = user.userBadges.map((ub) => ({
      id: ub.badge.id,
      name: ub.badge.name,
      description: ub.badge.description || '',
      icon: ub.badge.icon || '🏆',
      earnedAt: ub.earnedAt.toISOString(),
    }));

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      college: user.college,
      profilePictureUrl: user.profilePictureUrl,
      linkedinUrl: user.linkedinUrl,
      timezone: user.timezone,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      createdAt: user.createdAt.toISOString(),
      badges,
      stats: {
        totalTests: user._count.tests,
        completedLessons: user._count.lessonProgress,
      },
    };
  }

  async updateProfile(userId: string, data: UpdateProfileData) {
    const updateData: Record<string, unknown> = {};

    if (data.name !== undefined) {
      if (data.name.trim().length < 2) throw new ValidationError('Name must be at least 2 characters');
      updateData.name = data.name.trim();
    }
    if (data.college !== undefined) updateData.college = data.college?.trim() || null;
    if (data.linkedinUrl !== undefined) updateData.linkedinUrl = data.linkedinUrl?.trim() || null;
    if (data.timezone !== undefined) updateData.timezone = data.timezone;
    if (data.profilePictureUrl !== undefined) updateData.profilePictureUrl = data.profilePictureUrl?.trim() || null;

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: {
        userBadges: {
          include: { badge: true },
          orderBy: { earnedAt: 'desc' },
        },
      },
    });

    logger.info('Profile updated', { userId });

    const badges = user.userBadges.map((ub) => ({
      id: ub.badge.id,
      name: ub.badge.name,
      description: ub.badge.description || '',
      icon: ub.badge.icon || '🏆',
      earnedAt: ub.earnedAt.toISOString(),
    }));

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      college: user.college,
      profilePictureUrl: user.profilePictureUrl,
      linkedinUrl: user.linkedinUrl,
      timezone: user.timezone,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      createdAt: user.createdAt.toISOString(),
      badges,
    };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');

    const isValid = await comparePassword(currentPassword, user.passwordHash);
    if (!isValid) throw new AuthenticationError('Current password is incorrect');

    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.valid) {
      throw new ValidationError(passwordValidation.errors.join(', '));
    }

    const newHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    // Revoke all existing refresh tokens to force re-login on other devices
    await prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });

    logger.info('Password changed', { userId });
  }

  async getStats(userId: string) {
    const [tests, lessonProgress] = await Promise.all([
      prisma.test.findMany({
        where: { userId, status: 'COMPLETED' },
        select: { score: true, completedAt: true, subjectId: true, subject: { select: { name: true } } },
        orderBy: { completedAt: 'desc' },
      }),
      prisma.lessonProgress.count({
        where: { userId, completed: true },
      }),
    ]);

    const totalTests = tests.length;
    const avgScore = totalTests > 0
      ? tests.reduce((sum, t) => sum + Number(t.score || 0), 0) / totalTests
      : 0;

    // Subject breakdown
    const subjectMap: Record<string, { total: number; sum: number; name: string }> = {};
    for (const t of tests) {
      if (t.subjectId && t.subject) {
        if (!subjectMap[t.subjectId]) {
          subjectMap[t.subjectId] = { total: 0, sum: 0, name: t.subject.name };
        }
        subjectMap[t.subjectId].total++;
        subjectMap[t.subjectId].sum += Number(t.score || 0);
      }
    }

    const subjectAccuracy = Object.values(subjectMap).map((s) => ({
      subject: s.name,
      accuracy: s.total > 0 ? Math.round(s.sum / s.total) : 0,
      testsCount: s.total,
    }));

    // Performance over time (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentTests = tests.filter(
      (t) => t.completedAt && t.completedAt >= thirtyDaysAgo
    );

    const performanceOverTime = recentTests.map((t) => ({
      date: t.completedAt!.toISOString().split('T')[0],
      score: Number(t.score || 0),
    }));

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { currentStreak: true, longestStreak: true },
    });

    return {
      totalTests,
      averageScore: Math.round(avgScore),
      completedLessons: lessonProgress,
      currentStreak: user?.currentStreak || 0,
      longestStreak: user?.longestStreak || 0,
      subjectAccuracy,
      performanceOverTime,
    };
  }

  async getTestHistory(userId: string, limit: number) {
    const tests = await prisma.test.findMany({
      where: { userId, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
      take: limit,
      include: {
        subject: { select: { name: true } },
        chapter: { select: { name: true } },
      },
    });

    return tests.map((t) => ({
      id: t.id,
      testType: t.testType,
      subject: t.subject?.name || null,
      chapter: t.chapter?.name || null,
      score: Number(t.score || 0),
      totalQuestions: t.totalQuestions,
      correctAnswers: t.correctAnswers || 0,
      incorrectAnswers: t.incorrectAnswers || 0,
      durationSeconds: t.durationSeconds,
      completedAt: t.completedAt?.toISOString() || null,
    }));
  }
}

export const profileService = new ProfileService();
