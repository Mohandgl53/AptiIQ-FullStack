import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';
import { calendarDayKey, previousCalendarDay } from '../utils/calendar.js';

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

async function currentStreakAtLeast(userId: string, days: number): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { currentStreak: true } });
  return (user?.currentStreak || 0) >= days;
}

const BADGE_CRITERIA: BadgeCriteria[] = [
  {
    criteriaType: 'FIRST_LESSON',
    check: async (userId) => (await prisma.lessonProgress.count({ where: { userId, completed: true } })) >= 1,
  },
  {
    criteriaType: 'LESSONS_25',
    check: async (userId) => (await prisma.lessonProgress.count({ where: { userId, completed: true } })) >= 25,
  },
  {
    criteriaType: 'DOMAIN_EXPLORER',
    check: async (userId) => {
      const completed = await prisma.lessonProgress.findMany({
        where: { userId, completed: true },
        select: { lesson: { select: { chapter: { select: { subject: { select: { name: true } } } } } } },
      });
      const domains = new Set<string>();
      for (const item of completed) {
        const name = item.lesson.chapter.subject.name.toLowerCase();
        if (name.includes('quant')) domains.add('quantitative');
        if (name.includes('reason')) domains.add('reasoning');
        if (name.includes('verbal') || name.includes('english')) domains.add('verbal');
      }
      return domains.size === 3;
    },
  },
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
    criteriaType: 'STREAK_3',
    check: (userId) => currentStreakAtLeast(userId, 3),
  },
  {
    criteriaType: 'STREAK_7',
    check: async (userId) => {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { currentStreak: true } });
      return (user?.currentStreak || 0) >= 7;
    },
  },
  {
    criteriaType: 'STREAK_14',
    check: (userId) => currentStreakAtLeast(userId, 14),
  },
  {
    criteriaType: 'STREAK_30',
    check: async (userId) => {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { currentStreak: true } });
      return (user?.currentStreak || 0) >= 30;
    },
  },
  {
    criteriaType: 'STREAK_100',
    check: (userId) => currentStreakAtLeast(userId, 100),
  },
  {
    criteriaType: 'TESTS_5',
    check: async (userId) => {
      const [self, classTests] = await Promise.all([
        prisma.test.count({ where: { userId, status: 'COMPLETED' } }),
        prisma.testSubmission.count({ where: { studentId: userId } }),
      ]);
      return self + classTests >= 5;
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
    criteriaType: 'TESTS_25',
    check: async (userId) => {
      const [self, classTests] = await Promise.all([
        prisma.test.count({ where: { userId, status: 'COMPLETED' } }),
        prisma.testSubmission.count({ where: { studentId: userId } }),
      ]);
      return self + classTests >= 25;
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
    criteriaType: 'DIFFICULTY_CLIMBER',
    check: async (userId) => {
      const correctHardAnswers = await prisma.testAnswer.count({
        where: {
          isCorrect: true,
          question: { difficulty: 'HARD' },
          test: { is: { userId, status: 'COMPLETED' } },
        },
      });
      return correctHardAnswers >= 20;
    },
  },
  {
    criteriaType: 'IMPROVEMENT_20',
    check: async (userId, ctx) => {
      const tests = await prisma.test.findMany({
        where: { userId, status: 'COMPLETED', completedAt: { not: null } },
        orderBy: { completedAt: 'desc' },
        select: { score: true },
        take: 2,
      });
      if (tests.length < 2) return false;
      const newest = ctx?.score ?? Number(tests[0].score || 0);
      const previous = Number(tests[1].score || 0);
      return newest - previous >= 20;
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
      select: { currentStreak: true, longestStreak: true, lastActiveDate: true, timezone: true },
    });
    if (!user) return { currentStreak: 0, longestStreak: 0, isNewDay: false };

    const now = new Date();
    const lastActive = user.lastActiveDate;
    const timeZone = user.timezone || 'UTC';
    const todayKey = calendarDayKey(now, timeZone);

    // Already updated today — no change
    if (lastActive) {
      const lastActiveKey = calendarDayKey(lastActive, timeZone);
      if (lastActiveKey === todayKey) {
        return { currentStreak: user.currentStreak, longestStreak: user.longestStreak, isNewDay: false };
      }

      const isConsecutive = lastActiveKey === previousCalendarDay(todayKey);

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
