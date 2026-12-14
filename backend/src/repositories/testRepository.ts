import { prisma } from '../config/database.js';
import { Prisma, Test, TestStatus } from '@prisma/client';

export class TestRepository {
  async create(data: Prisma.TestCreateInput): Promise<Test> {
    return prisma.test.create({ data });
  }

  async findById(id: string) {
    return prisma.test.findUnique({
      where: { id },
      include: {
        scopeUnit: true,
        scopeTopics: { include: { topic: { include: { unit: { include: { subject: true } } } } } },
        testAnswers: {
          include: {
            topic: true,
            question: {
              include: {
                subject: { select: { name: true } },
                chapter: { select: { name: true } },
              },
            },
          },
          orderBy: { id: 'asc' },
        },
        violations: true,
        subject: true,
        chapter: true,
      },
    });
  }

  async updateStatus(id: string, status: TestStatus): Promise<Test> {
    return prisma.test.update({
      where: { id },
      data: { status, completedAt: new Date() },
    });
  }

  async submitTest(
    testId: string,
    score: number,
    correctAnswers: number,
    incorrectAnswers: number,
    durationSeconds: number,
    status: TestStatus = 'COMPLETED'
  ): Promise<Test> {
    return prisma.$transaction(async (tx) => {
      const test = await tx.test.findUnique({
        where: { id: testId },
        select: { status: true, completedAt: true },
      });

      if (!test) throw new Error('Test not found');
      if (test.status !== 'IN_PROGRESS' && !(test.status === 'AUTO_SUBMITTED' && !test.completedAt)) {
        throw new Error('Test already submitted');
      }

      return tx.test.update({
        where: { id: testId },
        data: {
          status,
          completedAt: new Date(),
          score,
          correctAnswers,
          incorrectAnswers,
          durationSeconds,
        },
      });
    });
  }

  async saveAnswer(
    testId: string,
    questionId: string,
    selectedAnswer: string,
    markedForReview: boolean,
    timeSpent: number
  ): Promise<void> {
    await prisma.testAnswer.upsert({
      where: {
        testId_questionId: { testId, questionId },
      },
      create: {
        testId,
        questionId,
        selectedAnswer,
        markedForReview,
        timeSpentSeconds: timeSpent,
        answeredAt: new Date(),
      },
      update: {
        selectedAnswer,
        markedForReview,
        timeSpentSeconds: timeSpent,
        answeredAt: new Date(),
      },
    });
  }

  async getUserTests(userId: string, limit: number = 10) {
    return prisma.test.findMany({
      where: { userId, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
      take: limit,
      include: {
        subject: true, chapter: true, scopeUnit: true,
        scopeTopics: { include: { topic: { include: { unit: true } } } },
      },
    });
  }

  async getTestStats(userId: string) {
    return prisma.test.aggregate({
      where: { userId, status: 'COMPLETED' },
      _count: true,
      _avg: { score: true },
    });
  }

  async recordViolation(testId: string, userId: string, violationType: string): Promise<number> {
    const [, updatedTest] = await prisma.$transaction([
      prisma.violation.create({
        data: {
          testId,
          userId,
          violationType: violationType as any,
        },
      }),
      prisma.test.update({
        where: { id: testId },
        data: {
          violationCount: { increment: 1 },
        },
        select: { violationCount: true },
      }),
    ]);
    return updatedTest.violationCount;
  }
}

export const testRepository = new TestRepository();
