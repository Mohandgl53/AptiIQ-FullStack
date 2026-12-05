import { Router } from 'express';
import { tournamentController } from '../controllers/tournamentController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// Public — list & detail (auth optional for isRegistered flag)
router.get('/', authenticate, tournamentController.getAll.bind(tournamentController));
router.get('/my', authenticate, tournamentController.getMyTournaments.bind(tournamentController));
router.get('/:id', authenticate, tournamentController.getById.bind(tournamentController));
router.get('/:id/leaderboard', authenticate, tournamentController.getLeaderboard.bind(tournamentController));

// Authenticated — register
router.post('/:id/register', authenticate, tournamentController.register.bind(tournamentController));

// Admin — create
router.post('/', authenticate, (req, res, next) => requireRole('ADMIN')(req, res, next), tournamentController.create.bind(tournamentController));

export default router;
