import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { analyticsService } from '../services/analyticsService.js';
import { successResponse } from '../utils/response.js';

export class AnalyticsController {
  async getStudentAnalytics(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const data = await analyticsService.getStudentAnalytics(userId);
      res.json(successResponse(data));
    } catch (error) { next(error); }
  }
}

export const analyticsController = new AnalyticsController();
