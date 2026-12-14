import { Router } from 'express';
import { learningController } from '../controllers/learningController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/curriculum', learningController.getCurriculum.bind(learningController));
router.get('/curriculum/topics/:topicId/lessons', learningController.getTopicLessons.bind(learningController));
router.get('/subjects', learningController.getSubjects.bind(learningController));
router.get('/subjects/:subjectId/chapters', learningController.getChapters.bind(learningController));
router.get('/chapters/:chapterId/lessons', learningController.getLessons.bind(learningController));
router.get('/lessons/:lessonId', learningController.getLesson.bind(learningController));
router.post('/lessons/:lessonId/complete', learningController.markLessonComplete.bind(learningController));
router.get('/progress', learningController.getUserProgress.bind(learningController));

// Teacher: create lesson
router.post('/chapters/:chapterId/lessons', (req, res, next) => requireRole('TEACHER')(req, res, next), learningController.createLesson.bind(learningController));

export default router;
