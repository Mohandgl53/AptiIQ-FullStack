import { prisma } from '../config/database.js';
import { NotFoundError, AuthorizationError } from '../utils/errors.js';
import { logger } from '../config/logger.js';

export class AdminService {
  // ── Platform Stats ──────────────────────────────────────────────────────────
  async getPlatformStats() {
    const [totalUsers, totalStudents, totalTeachers, completedPracticeTests, teacherTests, totalQuestions, totalSubjects, recentUsers] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: 'STUDENT' } }),
        prisma.user.count({ where: { role: 'TEACHER' } }),
        prisma.test.count({ where: { status: 'COMPLETED' } }),
        prisma.teacherTest.count(),
        prisma.question.count(),
        prisma.subject.count(),
        prisma.user.count({
          where: { lastActiveDate: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        }),
      ]);

    const totalTests = completedPracticeTests + teacherTests;
    return {
      totalUsers,
      totalStudents,
      totalTeachers,
      totalTests,
      completedPracticeTests,
      teacherTests,
      totalQuestions,
      totalSubjects,
      activeToday: recentUsers,
    };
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
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');
    await prisma.user.delete({ where: { id: userId } });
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
  async getQuestions(subjectId?: string, chapterId?: string, difficulty?: string) {
    return prisma.question.findMany({
      where: {
        ...(subjectId && { subjectId }),
        ...(chapterId && { chapterId }),
        ...(difficulty && difficulty !== 'all' && { difficulty: difficulty.toUpperCase() as any }),
      },
      include: {
        subject: { select: { name: true } },
        chapter: { select: { name: true } },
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
  }) {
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
      },
      include: {
        subject: { select: { name: true } },
        chapter: { select: { name: true } },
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
  }>) {
    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) throw new NotFoundError('Question');
    return prisma.question.update({
      where: { id: questionId },
      data: {
        ...data,
        ...(data.difficulty && { difficulty: data.difficulty.toUpperCase() as any }),
        ...(data.correctAnswer && { correctAnswer: data.correctAnswer.toUpperCase() }),
      },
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
