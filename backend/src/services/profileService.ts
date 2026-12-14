import { prisma } from '../config/database.js';
import { comparePassword, hashPassword, validatePasswordStrength } from '../utils/bcrypt.js';
import { AuthenticationError, ValidationError, NotFoundError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
import { deleteUserCompletely } from './userDeletionService.js';
import { normalizeNotificationPreferences, type NotificationPreferences } from './notificationPreferences.js';
import { calendarDayKey, previousCalendarDay } from '../utils/calendar.js';

const displayableStreak = (user: { currentStreak: number; lastActiveDate: Date | null; timezone: string }) => {
  if (!user.lastActiveDate) return 0;
  const today = calendarDayKey(new Date(), user.timezone || 'UTC');
  const lastActive = calendarDayKey(user.lastActiveDate, user.timezone || 'UTC');
  return lastActive === today || lastActive === previousCalendarDay(today) ? user.currentStreak : 0;
};

interface UpdateProfileData {
  name?: string;
  college?: string;
  linkedinUrl?: string;
  timezone?: string;
  profilePictureUrl?: string;
  notificationPreferences?: Partial<NotificationPreferences>;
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
            submissions: true,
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
      icon: ub.badge.icon || 'trophy',
      criteriaType: ub.badge.criteriaType,
      earnedAt: ub.earnedAt.toISOString(),
    }));

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      hasPassword: user.passwordHash !== 'GOOGLE_OAUTH_NO_PASSWORD',
      college: user.college,
      profilePictureUrl: user.profilePictureUrl,
      linkedinUrl: user.linkedinUrl,
      timezone: user.timezone,
      notificationPreferences: normalizeNotificationPreferences(user.notificationPreferences),
      currentStreak: displayableStreak(user),
      longestStreak: user.longestStreak,
      createdAt: user.createdAt.toISOString(),
      badges,
      stats: {
        totalTests: user._count.tests + user._count.submissions,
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
    if (data.notificationPreferences !== undefined) {
      updateData.notificationPreferences = normalizeNotificationPreferences(data.notificationPreferences);
    }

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
      icon: ub.badge.icon || 'trophy',
      criteriaType: ub.badge.criteriaType,
      earnedAt: ub.earnedAt.toISOString(),
    }));

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      hasPassword: user.passwordHash !== 'GOOGLE_OAUTH_NO_PASSWORD',
      college: user.college,
      profilePictureUrl: user.profilePictureUrl,
      linkedinUrl: user.linkedinUrl,
      timezone: user.timezone,
      notificationPreferences: normalizeNotificationPreferences(user.notificationPreferences),
      currentStreak: displayableStreak(user),
      longestStreak: user.longestStreak,
      createdAt: user.createdAt.toISOString(),
      badges,
    };
  }

  async changePassword(userId: string, currentPassword: string | undefined, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');

    const hasPassword = user.passwordHash !== 'GOOGLE_OAUTH_NO_PASSWORD';
    if (hasPassword) {
      if (!currentPassword || !(await comparePassword(currentPassword, user.passwordHash))) {
        throw new AuthenticationError('Current password is incorrect');
      }
    }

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

  /**
   * Permanently deletes the signed-in user's own account and all of their
   * data. Requires the typed DELETE confirmation and, for accounts with a
   * password, the current password. Google-only accounts have no password
   * to check (their session is the proof of identity).
   */
  async deleteAccount(userId: string, password: string | undefined, confirmation: string) {
    if (confirmation !== 'DELETE') {
      throw new ValidationError('Type DELETE to confirm account deletion');
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');

    const hasPassword = user.passwordHash !== 'GOOGLE_OAUTH_NO_PASSWORD';
    if (hasPassword && (!password || !(await comparePassword(password, user.passwordHash)))) {
      throw new AuthenticationError('Password is incorrect');
    }

    await deleteUserCompletely(userId);
  }

  /**
   * Builds a portable JSON export of everything stored about the account
   * (profile, tests, progress, badges, notifications, submissions, classes).
   * Secrets (password hash, tokens) are never included.
   */
  async getAccountExport(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userBadges: { include: { badge: true }, orderBy: { earnedAt: 'desc' } },
        tests: { orderBy: { startedAt: 'desc' } },
        lessonProgress: { include: { lesson: { select: { id: true, name: true } } }, orderBy: { completedAt: 'desc' } },
        notifications: { orderBy: { createdAt: 'desc' } },
        submissions: { orderBy: { submittedAt: 'desc' } },
        tournamentParticipations: true,
        teacherClasses: { select: { id: true, name: true, code: true, subject: true, description: true, createdAt: true } },
        studentClasses: { include: { class: { select: { id: true, name: true, code: true, subject: true } } } },
        teacherMaterials: { select: { id: true, title: true, type: true, category: true, classId: true, createdAt: true } },
      },
    });
    if (!user) throw new NotFoundError('User');

    const badges = user.userBadges.map((ub) => ({
      id: ub.badge.id,
      name: ub.badge.name,
      description: ub.badge.description || '',
      icon: ub.badge.icon || 'trophy',
      criteriaType: ub.badge.criteriaType,
      earnedAt: ub.earnedAt.toISOString(),
    }));

    return {
      exportedAt: new Date().toISOString(),
      account: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        college: user.college,
        linkedinUrl: user.linkedinUrl,
        timezone: user.timezone,
        profilePictureUrl: user.profilePictureUrl,
        createdAt: user.createdAt.toISOString(),
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        notificationPreferences: normalizeNotificationPreferences(user.notificationPreferences),
      },
      badges,
      tests: user.tests,
      lessonProgress: user.lessonProgress,
      notifications: user.notifications,
      submissions: user.submissions,
      enrolledClasses: user.studentClasses.map((sc) => ({ class: sc.class, joinedAt: sc.joinedAt })),
      teachingClasses: user.teacherClasses,
      materialsShared: user.teacherMaterials,
      tournamentParticipations: user.tournamentParticipations,
    };
  }

  async getStats(userId: string) {
    const [tests, lessonProgress, chapters] = await Promise.all([
      prisma.test.findMany({
        where: { userId, status: 'COMPLETED' },
        select: { score: true, totalQuestions: true, completedAt: true, subjectId: true, subject: { select: { name: true } }, chapterId: true, chapter: { select: { name: true } } },
        orderBy: { completedAt: 'desc' },
      }),
      prisma.lessonProgress.count({
        where: { userId, completed: true },
      }),
      prisma.chapter.findMany({
        include: {
          subject: { select: { name: true } },
          lessons: {
            select: { lessonProgress: { where: { userId, completed: true }, select: { id: true } } },
          },
        },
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

    const chapterTests = new Map<string, { name: string; subject: string; scoreTotal: number; testsCount: number; questionsCount: number }>();
    for (const test of tests) {
      if (!test.chapterId || !test.chapter) continue;
      const existing = chapterTests.get(test.chapterId) ?? {
        name: test.chapter.name,
        subject: test.subject?.name ?? 'Aptitude',
        scoreTotal: 0,
        testsCount: 0,
        questionsCount: 0,
      };
      existing.scoreTotal += Number(test.score || 0);
      existing.testsCount += 1;
      existing.questionsCount += test.totalQuestions;
      chapterTests.set(test.chapterId, existing);
    }

    const topicStrengths = chapters.map((chapter) => {
      const totalLessons = chapter.lessons.length;
      const completedLessons = chapter.lessons.filter((lesson) => lesson.lessonProgress.length > 0).length;
      const testStats = chapterTests.get(chapter.id);
      const averageScore = testStats && testStats.testsCount > 0
        ? Math.round(testStats.scoreTotal / testStats.testsCount)
        : null;
      return {
        id: chapter.id,
        topic: chapter.name,
        subject: chapter.subject.name,
        completedLessons,
        totalLessons,
        testsCount: testStats?.testsCount ?? 0,
        questionsCount: testStats?.questionsCount ?? 0,
        averageScore,
      };
    }).filter((topic) => topic.testsCount >= 2 && topic.questionsCount >= 20 && (topic.averageScore ?? 0) >= 80)
      .sort((a, b) => (b.averageScore ?? 0) - (a.averageScore ?? 0) || b.testsCount - a.testsCount);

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
      topicStrengths,
      performanceOverTime,
    };
  }

  async getTestHistory(userId: string, limit: number) {
    const [tests, submissions] = await Promise.all([
      prisma.test.findMany({
        where: { userId, status: 'COMPLETED' },
        orderBy: { completedAt: 'desc' },
        take: limit,
        include: {
          subject: { select: { name: true } }, chapter: { select: { name: true } },
          scopeUnit: { select: { name: true } },
          scopeTopics: { include: { topic: { select: { name: true } } } },
          testAnswers: { select: { topicNameSnapshot: true, topic: { select: { name: true } } } },
        },
      }),
      prisma.testSubmission.findMany({
        where: { studentId: userId },
        orderBy: { submittedAt: 'desc' },
        take: limit,
        include: { test: { select: { title: true, subject: true, totalMarks: true, questions: { select: { id: true, correctAnswer: true } } } } },
      }),
    ]);

    const selfHistory = tests.map((t) => ({
      id: t.id,
      testType: String(t.testType),
      subject: t.subject?.name || null,
      chapter: t.chapter?.name || null,
      scopeType: t.scopeType,
      scopeName: t.scopeNameSnapshot || t.scopeUnit?.name || null,
      topicNames: [...new Set(t.testAnswers.map((answer) => answer.topicNameSnapshot || answer.topic?.name).filter((name): name is string => Boolean(name)))],
      score: Number(t.score || 0),
      totalQuestions: t.totalQuestions,
      correctAnswers: t.correctAnswers || 0,
      completedAt: t.completedAt?.toISOString() || null,
    }));

    const classHistory = submissions.map((submission) => {
      const answerMap = submission.answers && typeof submission.answers === 'object'
        ? submission.answers as Record<string, { isCorrect?: boolean }>
        : {};
      const correctAnswers = Object.values(answerMap).filter((answer) => answer.isCorrect).length;
      const totalQuestions = submission.test.questions.length;
      const score = submission.test.totalMarks > 0
        ? Math.round((Number(submission.score || 0) / submission.test.totalMarks) * 100)
        : 0;
      return {
        id: submission.id,
        testType: 'CLASS_TEST',
        subject: submission.test.subject || submission.test.title,
        chapter: null,
        score,
        totalQuestions,
        correctAnswers,
        isClassTest: true,
        completedAt: submission.submittedAt.toISOString(),
      };
    });

    return [...selfHistory, ...classHistory]
      .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime())
      .slice(0, limit);
  }

  async getLessonHistory(userId: string, limit: number) {
    const progress = await prisma.lessonProgress.findMany({
      where: { userId, completed: true, completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
      take: limit,
      include: {
        lesson: {
          select: {
            id: true,
            name: true,
            chapter: { select: { name: true, subject: { select: { name: true } } } },
          },
        },
      },
    });

    return progress.map((item) => ({
      id: item.lesson.id,
      name: item.lesson.name,
      chapter: item.lesson.chapter.name,
      subject: item.lesson.chapter.subject.name,
      completedAt: item.completedAt!.toISOString(),
    }));
  }

  async getActivity(userId: string, year: number) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true, timezone: true } });
    if (!user) throw new NotFoundError('User');
    const timeZone = user.timezone || 'UTC';
    const currentYear = Number(calendarDayKey(new Date(), timeZone).slice(0, 4));
    const createdYear = Number(calendarDayKey(user.createdAt, timeZone).slice(0, 4));
    if (!Number.isInteger(year) || year < 2000 || year > currentYear) {
      throw new ValidationError('Choose a valid activity year');
    }
    if (year < createdYear) {
      throw new ValidationError('Activity is available from the year your account was created');
    }

    // Include a one-day UTC margin because each activity is grouped by the
    // learner's timezone below, which may differ from UTC near New Year.
    const start = new Date(Date.UTC(year, 0, 1) - 24 * 60 * 60 * 1000);
    const end = year === currentYear ? new Date() : new Date(Date.UTC(year + 1, 0, 1) + 24 * 60 * 60 * 1000);

    const [tests, submissions, lessons] = await Promise.all([
      prisma.test.findMany({
        where: { userId, status: 'COMPLETED', completedAt: { gte: start, lt: end } },
        select: { completedAt: true },
      }),
      prisma.testSubmission.findMany({
        where: { studentId: userId, submittedAt: { gte: start, lt: end } },
        select: { submittedAt: true },
      }),
      prisma.lessonProgress.findMany({
        where: { userId, completed: true, completedAt: { gte: start, lt: end } },
        select: { completedAt: true },
      }),
    ]);

    const byDate = new Map<string, { date: string; count: number; tests: number; lessons: number }>();
    const addActivity = (date: Date | null, kind: 'test' | 'lesson') => {
      if (!date) return;
      const key = calendarDayKey(date, timeZone);
      if (!key.startsWith(`${year}-`)) return;
      const activity = byDate.get(key) ?? { date: key, count: 0, tests: 0, lessons: 0 };
      activity.count += 1;
      if (kind === 'test') activity.tests += 1;
      else activity.lessons += 1;
      byDate.set(key, activity);
    };

    tests.forEach((test) => addActivity(test.completedAt, 'test'));
    submissions.forEach((submission) => addActivity(submission.submittedAt, 'test'));
    lessons.forEach((lesson) => addActivity(lesson.completedAt, 'lesson'));

    const activities = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
    return {
      year,
      activities,
      totalActivities: activities.reduce((total, day) => total + day.count, 0),
      activeDays: activities.length,
    };
  }
}

export const profileService = new ProfileService();
