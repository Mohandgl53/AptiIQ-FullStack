import { Router } from 'express';
import { leaderboardController } from '../controllers/leaderboardController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/global', leaderboardController.getGlobal.bind(leaderboardController));
router.get('/college', leaderboardController.getByCollege.bind(leaderboardController));
router.get('/subject/:subjectId', leaderboardController.getBySubject.bind(leaderboardController));

export default router;
