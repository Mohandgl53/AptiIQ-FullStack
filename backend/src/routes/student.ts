import { Router } from 'express';
import { studentController } from '../controllers/studentController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { z } from 'zod';

const router = Router();

router.use(authenticate);

const joinClassSchema = z.object({
  code: z.string().min(4),
});

const submitTestSchema = z.object({
  answers: z.record(z.string(), z.string()),
});

// Classes
router.post('/classes/join', validateBody(joinClassSchema), studentController.joinClassByCode.bind(studentController));
router.get('/classes', studentController.getMyClasses.bind(studentController));
router.get('/classes/:classId', studentController.getClassById.bind(studentController));
router.get('/classes/:classId/tests', studentController.getClassTests.bind(studentController));
router.get('/classes/:classId/materials', studentController.getClassMaterials.bind(studentController));
router.delete('/classes/:classId/leave', studentController.leaveClass.bind(studentController));

// Teacher tests
router.post('/tests/:testId/submit', validateBody(submitTestSchema), studentController.submitTeacherTest.bind(studentController));
router.get('/tests/:testId/result', studentController.getTestResult.bind(studentController));
router.get('/tests/:testId/questions', studentController.getTeacherTestQuestions.bind(studentController));

// Dashboard
router.get('/dashboard', studentController.getDashboard.bind(studentController));

export default router;
