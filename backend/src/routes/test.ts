import { Router } from 'express';
import { testController } from '../controllers/testController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { testLimiter } from '../middleware/rateLimiter.js';
import { z } from 'zod';

const router = Router();

const startTestSchema = z.object({
  testType: z.enum(['PRACTICE', 'CHAPTER', 'FULL']),
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  questionCount: z.number().min(1).max(100).optional(),
  durationMinutes: z.number().int().min(1).max(240).optional(),
  scope: z.discriminatedUnion('type', [
    z.object({ type: z.literal('DOMAIN'), subjectId: z.string().min(1) }),
    z.object({ type: z.literal('UNIT'), unitId: z.string().min(1) }),
    z.object({ type: z.literal('TOPIC'), topicId: z.string().min(1) }),
    z.object({ type: z.literal('TOPICS'), topicIds: z.array(z.string().min(1)).min(1).max(40) }),
    z.object({ type: z.literal('LEGACY_CHAPTER'), chapterId: z.string().min(1), subjectId: z.string().optional() }),
    z.object({ type: z.literal('ALL') }),
  ]).optional(),
});

const saveAnswerSchema = z.object({
  questionId: z.string(),
  selectedAnswer: z.string().length(1),
  markedForReview: z.boolean(),
  timeSpent: z.number().min(0),
});

const violationSchema = z.object({
  violationType: z.enum(['TAB_SWITCH', 'EXIT_FULLSCREEN', 'RIGHT_CLICK', 'COPY_PASTE',
    'tab-switch', 'fullscreen-exit', 'right-click', 'screen-change', 'copy-paste']),
});

router.use(authenticate);

router.post('/start', testLimiter, validateBody(startTestSchema), testController.startTest.bind(testController));
router.get('/user/history', testController.getUserTests.bind(testController));
router.get('/:testId', testController.getTest.bind(testController));
router.post('/:testId/answer', validateBody(saveAnswerSchema), testController.saveAnswer.bind(testController));
router.post('/:testId/submit', testController.submitTest.bind(testController));
router.post('/:testId/violation', validateBody(violationSchema), testController.recordViolation.bind(testController));

export default router;
