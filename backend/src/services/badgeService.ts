import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';

// ── Badge criteria definitions ────────────────────────────────────────────────
// Each entry maps a criteriaType to a check function.
// The check receives the userId and returns true if the badge should be awarded.

interface BadgeCriteria {
  criteriaType: string;
  check: (userId: string, context?: BadgeContext) => Promise<boolean>;
}

interface BadgeContext {
  score?: number;          // 0-100 percentage
  testType?: string;
  subjectId?: string;
}

const BADGE_CRITERIA: BadgeCriteria[] = [
  {
    criteriaType: 'FIRST_TEST',
    check: async (userId) => {
      const count = await prisma.test.count({ where: { userId, status: 'COMPLETED' } });
      const teacherCount = await prisma.testSubmission.count({ where: { studentId: userId } });
      return count + teacherCount >= 1;
    },
  },
  {
    criteriaType: 'PERFECT_SCORE',
    check: async (userId, ctx) => {
      if (ctx?.score !== undefined) return ctx.score >= 100;
      // Check historical
      const perfect = await prisma.test.findFirst({
        where: { userId, status: 'COMPLETED', score: { gte: 100 } },
      });
      return !!perfect;
    },
  },
  {
    criteriaType: 'STREAK_7',
    check: async (userId) => {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { currentStreak: true } });
      return (user?.currentStreak || 0) >= 7;
    },
  },
  {
    criteriaType: 'STREAK_30',
    check: async (userId) => {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { currentStreak: true } });
      return (user?.currentStreak || 0) >= 30;
    },
  },
  {
    criteriaType: 'TESTS_10',
    check: async (userId) => {
      const count = await prisma.test.count({ where: { userId, status: 'COMPLETED' } });
      const teacherCount = await prisma.testSubmission.count({ where: { studentId: userId } });
      return count + teacherCount >= 10;
    },
  },
  {
    criteriaType: 'TESTS_50',
    check: async (userId) => {
      const count = await prisma.test.count({ where: { userId, status: 'COMPLETED' } });
      const teacherCount = await prisma.testSubmission.count({ where: { studentId: userId } });
      return count + teacherCount >= 50;
    },
  },
  {
    criteriaType: 'HIGH_SCORER',
    check: async (userId, ctx) => {
      if (ctx?.score !== undefined) return ctx.score >= 90;
      const highScore = await prisma.test.findFirst({
        where: { userId, status: 'COMPLETED', score: { gte: 90 } },
      });
      return !!highScore;
    },
  },
  {
    criteriaType: 'SUBJECT_MASTERY',
    check: async (userId, ctx) => {
      if (!ctx?.subjectId) return false;
      // All lessons in the subject completed
      const totalLessons = await prisma.lesson.count({
        where: { chapter: { subjectId: ctx.subjectId } },
      });
      if (totalLessons === 0) return false;
      const completedLessons = await prisma.lessonProgress.count({
        where: { userId, completed: true, lesson: { chapter: { subjectId: ctx.subjectId } } },
      });
      return completedLessons >= totalLessons;
    },
  },
  {
    criteriaType: 'FAST_LEARNER',
    check: async (userId) => {
      const count = await prisma.lessonProgress.count({ where: { userId, completed: true } });
      return count >= 10;
    },
  },
];

export class BadgeService {
  // Award all badges the user qualifies for (idempotent — won't double-award)
  async checkAndAwardBadges(userId: string, context?: BadgeContext): Promise<string[]> {
    const awarded: string[] = [];

    // Get all badge definitions from DB
    const allBadges = await prisma.badge.findMany();

    // Get already-earned badge IDs
    const earned = await prisma.userBadge.findMany({
      where: { userId },
      select: { badgeId: true },
    });
    const earnedIds = new Set(earned.map(e => e.badgeId));

    for (const badge of allBadges) {
      if (earnedIds.has(badge.id)) continue; // already earned

      const criteria = BADGE_CRITERIA.find(c => c.criteriaType === badge.criteriaType);
      if (!criteria) continue;

      try {
        const qualifies = await criteria.check(userId, context);
        if (qualifies) {
          await prisma.userBadge.create({
            data: { userId, badgeId: badge.id },
          });
          awarded.push(badge.name);
          logger.info('Badge awarded', { userId, badge: badge.name });
        }
      } catch (err) {
        logger.error('Badge check failed', { userId, criteriaType: badge.criteriaType, err });
      }
    }

    return awarded;
  }

  // Update streak based on activity today
  async updateStreak(userId: string): Promise<{ currentStreak: number; longestStreak: number; isNewDay: boolean }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { currentStreak: true, longestStreak: true, lastActiveDate: true },
    });
    if (!user) return { currentStreak: 0, longestStreak: 0, isNewDay: false };

    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const lastActive = user.lastActiveDate;

    // Already updated today — no change
    if (lastActive) {
      const lastActiveDay = new Date(Date.UTC(
        lastActive.getUTCFullYear(), lastActive.getUTCMonth(), lastActive.getUTCDate()
      ));
      if (lastActiveDay.getTime() === todayUTC.getTime()) {
        return { currentStreak: user.currentStreak, longestStreak: user.longestStreak, isNewDay: false };
      }

      const yesterdayUTC = new Date(todayUTC.getTime() - 24 * 60 * 60 * 1000);
      const isConsecutive = lastActiveDay.getTime() === yesterdayUTC.getTime();

      const newStreak = isConsecutive ? user.currentStreak + 1 : 1;
      const newLongest = Math.max(newStreak, user.longestStreak);

      await prisma.user.update({
        where: { id: userId },
        data: { currentStreak: newStreak, longestStreak: newLongest, lastActiveDate: now },
      });

      return { currentStreak: newStreak, longestStreak: newLongest, isNewDay: true };
    }

    // First ever activity
    await prisma.user.update({
      where: { id: userId },
      data: { currentStreak: 1, longestStreak: Math.max(1, user.longestStreak), lastActiveDate: now },
    });

    return { currentStreak: 1, longestStreak: Math.max(1, user.longestStreak), isNewDay: true };
  }

  // Called after any test completion or lesson completion
  async onActivity(userId: string, context?: BadgeContext): Promise<{ newBadges: string[]; streak: number }> {
    const streakResult = await this.updateStreak(userId);
    const newBadges = await this.checkAndAwardBadges(userId, context);
    return { newBadges, streak: streakResult.currentStreak };
  }
}

export const badgeService = new BadgeService();
