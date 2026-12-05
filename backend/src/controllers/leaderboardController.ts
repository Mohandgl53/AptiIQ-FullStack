import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { leaderboardService } from '../services/leaderboardService.js';
import { successResponse } from '../utils/response.js';

export class LeaderboardController {
  async getGlobal(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const limit = parseInt(req.query.limit as string) || 100;
      const data = await leaderboardService.getGlobal(userId, limit);
      res.json(successResponse(data));
    } catch (error) { next(error); }
  }

  async getByCollege(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const data = await leaderboardService.getByCollege(userId);
      res.json(successResponse(data));
    } catch (error) { next(error); }
  }

  async getBySubject(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const subjectId = String(req.params.subjectId);
      const userId = req.user!.userId;
      const data = await leaderboardService.getBySubject(subjectId, userId);
      res.json(successResponse(data));
    } catch (error) { next(error); }
  }
}

export const leaderboardController = new LeaderboardController();
