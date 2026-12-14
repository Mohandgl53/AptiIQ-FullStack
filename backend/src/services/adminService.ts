import { prisma } from '../config/database.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
import { deleteUserCompletely } from './userDeletionService.js';

export class AdminService {
  // ── Platform Stats ──────────────────────────────────────────────────────────
  async getPlatformStats() {
    const now = new Date();
    const [
      totalUsers,
      totalStudents,
      totalTeachers,
      totalAdmins,
      blockedUsers,
      completedPracticeTests,
      teacherTests,
      totalQuestions,
      totalSubjects,
      totalUnits,
      totalTopics,
      totalLessons,
      unclassifiedQuestions,
      unclassifiedLessons,
      recentUsers,
      testsInProgress,
      autoSubmittedTests,
      totalViolations,
      totalClasses,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'TEACHER' } }),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { lockedUntil: { gt: now } } }),
      prisma.test.count({ where: { status: 'COMPLETED' } }),
      prisma.teacherTest.count(),
      prisma.question.count(),
      prisma.subject.count(),
      prisma.curriculumUnit.count(),
      prisma.topic.count(),
      prisma.lesson.count(),
      prisma.question.count({ where: { topicId: null } }),
      prisma.lesson.count({ where: { topicId: null } }),
      prisma.user.count({
        where: { lastActiveDate: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      }),
      prisma.test.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.test.count({ where: { status: 'AUTO_SUBMITTED' } }),
      prisma.violation.count(),
      prisma.class.count(),
    ]);

    const totalTests = completedPracticeTests + teacherTests;
    return {
      totalUsers,
      totalStudents,
      totalTeachers,
      totalAdmins,
      blockedUsers,
      totalTests,
      completedPracticeTests,
      teacherTests,
      totalQuestions,
      totalSubjects,
      totalUnits,
      totalTopics,
      totalLessons,
      unclassifiedQuestions,
      unclassifiedLessons,
      activeToday: recentUsers,
      testsInProgress,
      autoSubmittedTests,
      totalViolations,
      totalClasses,
    };
  }

  // ── Assessment oversight ────────────────────────────────────────────────────
  async getTests(filters: { status?: string; flagged?: boolean } = {}) {
    return prisma.test.findMany({
      where: {
        ...(filters.status && filters.status !== 'all' && { status: filters.status as never }),
        ...(filters.flagged && {
          OR: [{ violationCount: { gt: 0 } }, { status: 'AUTO_SUBMITTED' }],
        }),
      },
      select: {
        id: true,
        testType: true,
        scopeType: true,
        scopeNameSnapshot: true,
        status: true,
        score: true,
        totalQuestions: true,
        correctAnswers: true,
        incorrectAnswers: true,
        violationCount: true,
        startedAt: true,
        completedAt: true,
        durationSeconds: true,
        user: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { testAnswers: true, violations: true } },
      },
      orderBy: { startedAt: 'desc' },
      take: 200,
    });
  }

  // ── Users ────────────────────────────────────────────────────────────────────
  async getUsers(search?: string, role?: string) {
    return prisma.user.findMany({
      where: {
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }),
        ...(role && role !== 'all' && { role: role.toUpperCase() as any }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        college: true,
        createdAt: true,
        lockedUntil: true,
        currentStreak: true,
        _count: { select: { tests: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async blockUser(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');
    // Lock for 100 years = effectively blocked
    return prisma.user.update({
      where: { id: userId },
      data: { lockedUntil: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000) },
    });
  }

  async unblockUser(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');
    return prisma.user.update({
      where: { id: userId },
      data: { lockedUntil: null, failedLoginAttempts: 0 },
    });
  }

  async deleteUser(userId: string) {
    // Same complete, permanent deletion as self-service account deletion:
    // the user row and every cascaded record are removed from the database.
    await deleteUserCompletely(userId);
    logger.info('User deleted by admin', { userId });
  }

  async changeUserRole(userId: string, role: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');
    return prisma.user.update({
      where: { id: userId },
      data: { role: role.toUpperCase() as any },
    });
  }

  // ── Questions ────────────────────────────────────────────────────────────────
  async getQuestions(filters: { subjectId?: string; chapterId?: string; difficulty?: string; unitId?: string; topicId?: string; unclassified?: boolean } = {}) {
    return prisma.question.findMany({
      where: {
        ...(filters.subjectId && { subjectId: filters.subjectId }),
        ...(filters.chapterId && { chapterId: filters.chapterId }),
        ...(filters.difficulty && filters.difficulty !== 'all' && { difficulty: filters.difficulty.toUpperCase() as any }),
        ...(filters.unitId && { topic: { unitId: filters.unitId } }),
        ...(filters.topicId && { topicId: filters.topicId }),
        ...(filters.unclassified && { topicId: null }),
      },
      include: {
        subject: { select: { id: true, name: true } },
        chapter: { select: { id: true, name: true } },
        topic: { select: { id: true, name: true, unit: { select: { id: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
  }

  async createQuestion(data: {
    subjectId: string;
    chapterId?: string;
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctAnswer: string;
    difficulty: string;
    explanation?: string;
      topicId?: string | null;
  }) {
    await this.validateTopicAssignment(data.subjectId, data.chapterId, data.topicId);
    return prisma.question.create({
      data: {
        subjectId: data.subjectId,
        chapterId: data.chapterId || null,
        questionText: data.questionText,
        optionA: data.optionA,
        optionB: data.optionB,
        optionC: data.optionC,
        optionD: data.optionD,
        correctAnswer: data.correctAnswer.toUpperCase(),
        difficulty: data.difficulty.toUpperCase() as any,
        explanation: data.explanation,
        topicId: data.topicId || null,
      },
      include: {
        subject: { select: { id: true, name: true } },
        chapter: { select: { id: true, name: true } },
        topic: { select: { id: true, name: true, unit: { select: { id: true, name: true } } } },
      },
    });
  }

  async updateQuestion(questionId: string, data: Partial<{
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctAnswer: string;
    difficulty: string;
    explanation: string;
    topicId: string | null;
  }>) {
    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) throw new NotFoundError('Question');
    if (data.topicId !== undefined) await this.validateTopicAssignment(question.subjectId, question.chapterId ?? undefined, data.topicId);
    return prisma.question.update({
      where: { id: questionId },
      data: {
        ...data,
        ...(data.difficulty && { difficulty: data.difficulty.toUpperCase() as any }),
        ...(data.correctAnswer && { correctAnswer: data.correctAnswer.toUpperCase() }),
        ...(data.topicId !== undefined && { topicId: data.topicId }),
      },
      include: { subject: { select: { name: true } }, chapter: { select: { name: true } }, topic: { select: { id: true, name: true, unit: { select: { id: true, name: true } } } } },
    });
  }

  private async validateTopicAssignment(subjectId: string, chapterId: string | undefined, topicId?: string | null) {
    if (!topicId) return;
    const topic = await prisma.topic.findFirst({
      where: { id: topicId, isActive: true, unit: { isActive: true, subjectId } },
      select: { id: true },
    });
    if (!topic) throw new ValidationError('The selected Topic does not belong to this question’s Domain.');
    if (chapterId) {
      const chapter = await prisma.chapter.findUnique({ where: { id: chapterId }, select: { subjectId: true } });
      if (!chapter || chapter.subjectId !== subjectId) throw new ValidationError('The selected legacy Chapter does not belong to this question’s Domain.');
    }
  }

  async getLessonsForClassification(filters: { subjectId?: string; chapterId?: string; topicId?: string; unclassified?: boolean } = {}) {
    return prisma.lesson.findMany({
      where: {
        ...(filters.chapterId && { chapterId: filters.chapterId }),
        ...(filters.subjectId && { chapter: { subjectId: filters.subjectId } }),
        ...(filters.topicId && { topicId: filters.topicId }),
        ...(filters.unclassified && { topicId: null }),
      },
      include: {
        chapter: { select: { id: true, name: true, subjectId: true, subject: { select: { id: true, name: true } } } },
        topic: { select: { id: true, name: true, unitId: true, unit: { select: { name: true, subjectId: true } } } },
        _count: { select: { lessonProgress: true } },
      },
      orderBy: [{ chapter: { orderIndex: 'asc' } }, { orderIndex: 'asc' }],
      take: 500,
    });
  }

  async setLessonTopic(lessonId: string, topicId: string | null, requestedTopicOrderIndex?: number) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId }, include: { chapter: { select: { subjectId: true } } },
    });
    if (!lesson) throw new NotFoundError('Lesson');
    if (!topicId) {
      return prisma.lesson.update({ where: { id: lessonId }, data: { topicId: null, topicOrderIndex: null }, include: { chapter: true } });
    }
    const topic = await prisma.topic.findFirst({
      where: { id: topicId, isActive: true, unit: { isActive: true, subjectId: lesson.chapter.subjectId } },
      select: { id: true },
    });
    if (!topic) throw new ValidationError('The selected Topic does not belong to this lesson’s Domain.');
    let topicOrderIndex = requestedTopicOrderIndex;
    if (topicOrderIndex === undefined) {
      if (lesson.topicId === topicId && lesson.topicOrderIndex !== null) topicOrderIndex = lesson.topicOrderIndex;
      else topicOrderIndex = ((await prisma.lesson.aggregate({ where: { topicId }, _max: { topicOrderIndex: true } }))._max.topicOrderIndex ?? 0) + 1;
    }
    if (!Number.isInteger(topicOrderIndex) || topicOrderIndex < 1) throw new ValidationError('Topic lesson order must be a positive whole number.');
    return prisma.lesson.update({
      where: { id: lessonId }, data: { topicId, topicOrderIndex },
      include: { chapter: true, topic: { include: { unit: true } } },
    });
  }

  async deleteQuestion(questionId: string) {
    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) throw new NotFoundError('Question');
    await prisma.question.delete({ where: { id: questionId } });
  }

  // ── Subjects & Chapters ──────────────────────────────────────────────────────
  async getSubjectsWithStats() {
    return prisma.subject.findMany({
      include: {
        _count: { select: { chapters: true, questions: true } },
      },
      orderBy: { orderIndex: 'asc' },
    });
  }

  async getChaptersBySubject(subjectId: string) {
    return prisma.chapter.findMany({
      where: { subjectId },
      include: {
        _count: { select: { lessons: true, questions: true } },
      },
      orderBy: { orderIndex: 'asc' },
    });
  }
}

export const adminService = new AdminService();
