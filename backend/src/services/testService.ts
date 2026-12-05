import { testRepository } from '../repositories/testRepository.js';
import { prisma } from '../config/database.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
import { badgeService } from './badgeService.js';
import seedrandom from 'seedrandom';

interface TestConfig {
  testType: 'PRACTICE' | 'CHAPTER' | 'FULL';
  subjectId?: string;
  chapterId?: string;
  questionCount: number;
}

export class TestService {
  async startTest(userId: string, config: TestConfig) {
    // Fetch questions based on test type
    let questions;
    
    if (config.testType === 'CHAPTER' && config.chapterId) {
      questions = await prisma.question.findMany({
        where: { chapterId: config.chapterId },
      });
    } else if (config.subjectId) {
      questions = await prisma.question.findMany({
        where: { subjectId: config.subjectId },
      });
    } else {
      questions = await prisma.question.findMany();
    }

    if (questions.length === 0) {
      throw new ValidationError('No questions available for this test');
    }

    // Generate seed for reproducible randomization
    const seed = `${userId}-${Date.now()}`;
    const rng = seedrandom(seed);
    
    // Shuffle and select questions
    const shuffled = questions.sort(() => rng() - 0.5);
    const selectedQuestions = shuffled.slice(0, Math.min(config.questionCount, questions.length));

    // Create test
    const test = await prisma.test.create({
      data: {
        userId,
        testType: config.testType,
        subjectId: config.subjectId,
        chapterId: config.chapterId,
        startedAt: new Date(),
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
      })),
    });

    logger.info('Test started', { testId: test.id, userId, testType: config.testType });

    // Return test with questions (without correct answers)
    const testWithQuestions = await prisma.test.findUnique({
      where: { id: test.id },
      include: {
        testAnswers: {
          include: {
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
      select: { userId: true, status: true },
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

    await testRepository.saveAnswer(
      testId,
      answer.questionId,
      answer.selectedAnswer,
      answer.markedForReview,
      answer.timeSpent
    );
  }

  async submitTest(testId: string, userId: string, bodyAnswers?: Record<string, string>) {
    const test = await testRepository.findById(testId);

    if (!test) throw new NotFoundError('Test');
    if (test.userId !== userId) throw new AuthorizationError('Not authorized');
    if (test.status !== 'IN_PROGRESS') throw new ValidationError('Test already submitted');

    // If frontend sent answers in the body, save them all first (overrides fire-and-forget)
    if (bodyAnswers && Object.keys(bodyAnswers).length > 0) {
      await Promise.all(
        Object.entries(bodyAnswers).map(([questionId, selectedAnswer]) =>
          testRepository.saveAnswer(testId, questionId, selectedAnswer, false, 0)
        )
      );
    }

    // Re-fetch after saving body answers to get latest selectedAnswer values
    const freshTest = await testRepository.findById(testId);
    if (!freshTest) throw new NotFoundError('Test');

    // Calculate score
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
    const durationSeconds = Math.floor((Date.now() - test.startedAt.getTime()) / 1000);

    await testRepository.submitTest(testId, score, correctCount, incorrectCount, durationSeconds);

    logger.info('Test submitted', { testId, userId, score, correctCount, totalQuestions: answers.length });

    badgeService.onActivity(userId, { score, testType: test.testType }).catch(err =>
      logger.error('Badge/streak update failed after test submit', { err })
    );

    return testRepository.findById(testId);
  }

  async recordViolation(testId: string, userId: string, violationType: string) {
    const test = await prisma.test.findUnique({
      where: { id: testId },
      select: { userId: true, status: true, violationCount: true },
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
    };
    const normalizedType = typeMap[violationType] || violationType;

    await testRepository.recordViolation(testId, userId, normalizedType);

    const newViolationCount = test.violationCount + 1;

    logger.warn('Test violation recorded', {
      testId,
      userId,
      violationType,
      count: newViolationCount,
    });

    // Auto-submit if 3 violations
    if (newViolationCount >= 3) {
      await prisma.test.update({
        where: { id: testId },
        data: { status: 'AUTO_SUBMITTED' },
      });

      logger.warn('Test auto-submitted due to violations', { testId, userId });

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
