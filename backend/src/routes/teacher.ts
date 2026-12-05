import { Router } from 'express';
import { teacherController } from '../controllers/teacherController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { z } from 'zod';

const router = Router();

// All routes require authentication and teacher role
router.use(authenticate);
router.use((req, res, next) => requireRole('TEACHER')(req, res, next));

// Validation schemas
const createClassSchema = z.object({
  name: z.string().min(2),
  subject: z.string().optional(),
  description: z.string().optional(),
});

const addStudentSchema = z.object({
  studentId: z.string().uuid(),
});

const joinClassSchema = z.object({
  code: z.string().min(6),
});

const createTestSchema = z.object({
  title: z.string().min(2),
  subject: z.string().optional(),
  duration: z.number().min(1),
  totalMarks: z.number().min(1),
  classId: z.string().uuid().optional(),
  questions: z.array(z.object({
    text: z.string(),
    options: z.array(z.string()).length(4),
    correctAnswer: z.number().min(0).max(3),
    marks: z.number().optional(),
  })),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isScheduled: z.boolean().optional(),
});

const gradeSubmissionSchema = z.object({
  score: z.number().min(0),
  feedback: z.string().optional(),
});

const createMaterialSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  content: z.string().optional(),
  fileUrl: z.string().optional(),
  type: z.enum(['NOTE', 'DOCUMENT', 'LINK', 'VIDEO']),
  classId: z.string().uuid().optional(),
});

// Classes
router.post('/classes', validateBody(createClassSchema), teacherController.createClass.bind(teacherController));
router.get('/classes', teacherController.getClasses.bind(teacherController));
router.get('/classes/:classId', teacherController.getClassById.bind(teacherController));
router.post('/classes/:classId/students', validateBody(addStudentSchema), teacherController.addStudentToClass.bind(teacherController));
router.get('/classes/:classId/students', teacherController.getClassStudents.bind(teacherController));
router.get('/classes/:classId/analytics', teacherController.getClassAnalytics.bind(teacherController));

// Tests
router.post('/tests', validateBody(createTestSchema), teacherController.createTest.bind(teacherController));
router.get('/tests', teacherController.getTests.bind(teacherController));
router.get('/tests/:testId', teacherController.getTestById.bind(teacherController));
router.put('/tests/:testId', teacherController.updateTest.bind(teacherController));
router.delete('/tests/:testId', teacherController.deleteTest.bind(teacherController));
router.get('/tests/:testId/submissions', teacherController.getTestSubmissions.bind(teacherController));
router.get('/tests/:testId/analytics', teacherController.getTestAnalytics.bind(teacherController));

// Submissions
router.post('/submissions/:submissionId/grade', validateBody(gradeSubmissionSchema), teacherController.gradeSubmission.bind(teacherController));

// Students
router.get('/students/:studentId/progress', teacherController.getStudentProgress.bind(teacherController));

// Materials
router.post('/materials', validateBody(createMaterialSchema), teacherController.createMaterial.bind(teacherController));
router.get('/materials', teacherController.getMaterials.bind(teacherController));
router.delete('/materials/:materialId', teacherController.deleteMaterial.bind(teacherController));

// Delete class
router.delete('/classes/:classId', teacherController.deleteClass.bind(teacherController));

// Teacher-level analytics (aggregated across all classes)
router.get('/analytics', teacherController.getTeacherAnalytics.bind(teacherController));

export default router;
