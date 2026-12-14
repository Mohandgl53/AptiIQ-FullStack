import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// Platform stats
router.get('/stats', adminController.getPlatformStats.bind(adminController));

// User management
router.get('/users', adminController.getUsers.bind(adminController));
router.put('/users/:userId/block', adminController.blockUser.bind(adminController));
router.put('/users/:userId/unblock', adminController.unblockUser.bind(adminController));
router.delete('/users/:userId', adminController.deleteUser.bind(adminController));
router.put('/users/:userId/role', adminController.changeUserRole.bind(adminController));

// Assessment oversight
router.get('/tests', adminController.getTests.bind(adminController));

// Question bank
router.get('/questions', adminController.getQuestions.bind(adminController));
router.post('/questions', adminController.createQuestion.bind(adminController));
router.put('/questions/:questionId', adminController.updateQuestion.bind(adminController));
router.delete('/questions/:questionId', adminController.deleteQuestion.bind(adminController));
router.get('/lessons/classification', adminController.getLessonsForClassification.bind(adminController));
router.put('/lessons/:lessonId/topic', adminController.setLessonTopic.bind(adminController));

// Subjects & chapters (read-only for now)
router.get('/subjects', adminController.getSubjectsWithStats.bind(adminController));
router.get('/subjects/:subjectId/chapters', adminController.getChaptersBySubject.bind(adminController));

export default router;
