import { testRepository } from '../repositories/testRepository.js';
import { prisma } from '../config/database.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
import { badgeService } from './badgeService.js';
import seedrandom from 'seedrandom';
import { CurriculumTestScope, questionScopeService } from './questionScopeService.js';

interface TestConfig {
  testType: 'PRACTICE' | 'CHAPTER' | 'FULL';
  subjectId?: string;
  chapterId?: string;
  questionCount: number;
  durationMinutes?: number;
  scope?: CurriculumTestScope;
}

export class TestService {
  async startTest(userId: string, config: TestConfig) {
    const resolvedScope = await questionScopeService.resolve(config);
    await questionScopeService.assertHasQuestions(resolvedScope.where);
    const questions = await prisma.question.findMany({
      where: resolvedScope.where,
      include: { topic: { select: { id: true, name: true } } },
    });

    // Generate seed for reproducible randomization
    const seed = `${userId}-${Date.now()}`;
    const rng = seedrandom(seed);
    
    // Shuffle and select questions
    const shuffled = questions.sort(() => rng() - 0.5);
    const selectedQuestions = shuffled.slice(0, Math.min(config.questionCount, questions.length));

    // Create test
    const durationMinutes = Math.min(240, Math.max(1, config.durationMinutes ?? 60));
    const test = await prisma.test.create({
      data: {
        userId,
        testType: config.testType,
        subjectId: resolvedScope.subjectId,
        chapterId: resolvedScope.chapterId,
        scopeType: resolvedScope.scopeType,
        scopeNameSnapshot: resolvedScope.scopeNameSnapshot,
        scopeUnitId: resolvedScope.scopeUnitId,
        ...(resolvedScope.topicIds.length > 0 && {
          scopeTopics: { create: resolvedScope.topicIds.map((topicId) => ({ topicId })) },
        }),
        startedAt: new Date(),
        expiresAt: new Date(Date.now() + durationMinutes * 60_000),
        totalQuestions: selectedQuestions.length,
        status: 'IN_PROGRESS',
        randomSeed: seed,
      },
    });

    // Create test answers
    await prisma.testAnswer.createMany({
      data: selectedQuestions.map((q) => ({
        testId: test.id,
        questionId: q.id,
        topicId: q.topicId,
        topicNameSnapshot: q.topic?.name ?? null,
      })),
    });

    logger.info('Test started', { testId: test.id, userId, testType: config.testType });

    // Return test with questions (without correct answers)
    const testWithQuestions = await prisma.test.findUnique({
      where: { id: test.id },
      include: {
        testAnswers: {
          include: {
            topic: { select: { id: true, name: true } },
            question: {
              select: {
                id: true,
                questionText: true,
                optionA: true,
                optionB: true,
                optionC: true,
                optionD: true,
                difficulty: true,
                // Don't include correctAnswer
              },
            },
          },
        },
      },
    });

    return testWithQuestions;
  }

  async getTest(testId: string, userId: string) {
    const test = await testRepository.findById(testId);
    
    if (!test) {
      throw new NotFoundError('Test');
    }
    
    if (test.userId !== userId) {
      throw new AuthorizationError('Not authorized to access this test');
    }

    // Remove correct answers if test is in progress
    if (test.status === 'IN_PROGRESS') {
      test.testAnswers = test.testAnswers.map((ta) => ({
        ...ta,
        question: {
          ...ta.question,
          correctAnswer: '',
          explanation: null,
        },
      })) as any;
    }

    return test;
  }

  async saveAnswer(
    testId: string,
    userId: string,
    answer: {
      questionId: string;
      selectedAnswer: string;
      markedForReview: boolean;
      timeSpent: number;
    }
  ) {
    const test = await prisma.test.findUnique({
      where: { id: testId },
      select: { userId: true, status: true, expiresAt: true },
    });

    if (!test) {
      throw new NotFoundError('Test');
    }

    if (test.userId !== userId) {
      throw new AuthorizationError('Not authorized');
    }

    if (test.status !== 'IN_PROGRESS') {
      throw new ValidationError('Test is not in progress');
    }

    // The countdown is anchored on the server so stopping or editing the
    // client-side timer cannot buy extra time.
    if (test.expiresAt && Date.now() > test.expiresAt.getTime()) {
      await this.finalizeTest(testId, userId, 'AUTO_SUBMITTED');
      throw new ValidationError('The test time limit has expired');
    }

    await testRepository.saveAnswer(
      testId,
      answer.questionId,
      answer.selectedAnswer,
      answer.markedForReview,
      answer.timeSpent
    );
  }

  private async finalizeTest(testId: string, userId: string, targetStatus: 'COMPLETED' | 'AUTO_SUBMITTED') {
    const freshTest = await testRepository.findById(testId);
    if (!freshTest) throw new NotFoundError('Test');

    const answers = freshTest.testAnswers;
    let correctCount = 0;

    for (const answer of answers) {
      const isCorrect = !!answer.selectedAnswer && answer.selectedAnswer === answer.question.correctAnswer;
      if (isCorrect) correctCount++;
      await prisma.testAnswer.update({
        where: { id: answer.id },
        data: { isCorrect },
      });
    }

    const score = answers.length > 0 ? (correctCount / answers.length) * 100 : 0;
    const incorrectCount = answers.filter(a => a.selectedAnswer && a.selectedAnswer !== a.question.correctAnswer).length;
    const durationSeconds = Math.max(0, Math.floor((Date.now() - freshTest.startedAt.getTime()) / 1000));

    await testRepository.submitTest(testId, score, correctCount, incorrectCount, durationSeconds, targetStatus);

    logger.info(targetStatus === 'AUTO_SUBMITTED' ? 'Test auto-submitted due to violations' : 'Test submitted', {
      testId,
      userId,
      score,
      correctCount,
      totalQuestions: answers.length,
    });

    import('./notificationService.js')
      .then(({ notificationService }) =>
        notificationService.push(userId, {
          category: 'testActivity',
          title: targetStatus === 'AUTO_SUBMITTED' ? 'Test Auto-Submitted' : 'Test Completed',
          message: `Scored ${Math.round(score)}% (${correctCount}/${answers.length} correct) in ${freshTest.scopeNameSnapshot || freshTest.testType}.`,
          type: targetStatus === 'AUTO_SUBMITTED' ? 'WARNING' : score >= 70 ? 'SUCCESS' : 'INFO',
          icon: targetStatus === 'AUTO_SUBMITTED' ? '⚠️' : score >= 70 ? '🎯' : '📊',
        }),
      )
      .catch(err => logger.error('Test completion notification failed', { err }));

    if (targetStatus === 'COMPLETED') {
      badgeService.onActivity(userId, { score, testType: freshTest.testType })
        .then(async ({ newBadges }) => {
          const { notificationService } = await import('./notificationService.js');
          return Promise.all(newBadges.map((name) => notificationService.push(userId, {
            title: 'Badge earned', message: `You earned the "${name}" badge.`, type: 'ACHIEVEMENT', category: 'achievements', icon: '🏅',
          })));
        })
        .catch(err => logger.error('Badge/streak update failed after test submit', { err }));
    }

    return testRepository.findById(testId);
  }

  async submitTest(testId: string, userId: string, bodyAnswers?: Record<string, string>) {
    const test = await testRepository.findById(testId);

    if (!test) throw new NotFoundError('Test');
    if (test.userId !== userId) throw new AuthorizationError('Not authorized');

    if (test.status === 'AUTO_SUBMITTED') {
      return test.completedAt ? test : this.finalizeTest(testId, userId, 'AUTO_SUBMITTED');
    }

    if (test.status !== 'IN_PROGRESS') throw new ValidationError('Test already submitted');

    // If frontend sent answers in the body, save them all first (overrides fire-and-forget)
    if (bodyAnswers && Object.keys(bodyAnswers).length > 0) {
      await Promise.all(
        Object.entries(bodyAnswers).map(([questionId, selectedAnswer]) =>
          testRepository.saveAnswer(testId, questionId, selectedAnswer, false, 0)
        )
      );
    }

    return this.finalizeTest(testId, userId, 'COMPLETED');
  }

  async recordViolation(testId: string, userId: string, violationType: string) {
    const test = await prisma.test.findUnique({
      where: { id: testId },
      select: { userId: true, status: true },
    });

    if (!test) throw new NotFoundError('Test');
    if (test.userId !== userId) throw new AuthorizationError('Not authorized');
    if (test.status !== 'IN_PROGRESS') throw new ValidationError('Test is not in progress');

    // Normalize frontend kebab-case to DB enum
    const typeMap: Record<string, string> = {
      'tab-switch': 'TAB_SWITCH',
      'fullscreen-exit': 'EXIT_FULLSCREEN',
      'right-click': 'RIGHT_CLICK',
      'screen-change': 'TAB_SWITCH', // closest equivalent
      'copy-paste': 'COPY_PASTE',
    };
    const normalizedType = typeMap[violationType] || violationType;

    const newViolationCount = await testRepository.recordViolation(testId, userId, normalizedType);

    logger.warn('Test violation recorded', {
      testId,
      userId,
      violationType,
      count: newViolationCount,
    });

    // Auto-submit and grade once 3 warnings are exceeded so score/completion are persisted
    if (newViolationCount > 3) {
      await this.finalizeTest(testId, userId, 'AUTO_SUBMITTED');

      return {
        violationCount: newViolationCount,
        autoSubmitted: true,
      };
    }

    return {
      violationCount: newViolationCount,
      autoSubmitted: false,
    };
  }

  async getUserTests(userId: string, limit: number) {
    return testRepository.getUserTests(userId, limit);
  }
}

export const testService = new TestService();
