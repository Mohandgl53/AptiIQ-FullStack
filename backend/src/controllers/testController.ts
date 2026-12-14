import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { testService } from '../services/testService.js';
import { successResponse } from '../utils/response.js';
import { socketService } from '../services/socketService.js';

export class TestController {
  async startTest(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testType, subjectId, chapterId, questionCount, durationMinutes, scope } = req.body;
      const userId = req.user!.userId;
      
      const test = await testService.startTest(userId, {
        testType,
        subjectId,
        chapterId,
        questionCount: questionCount || 15,
        durationMinutes,
        scope,
      });
      
      res.json(successResponse(test, 'Test started'));
    } catch (error) {
      next(error);
    }
  }

  async getTest(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const userId = req.user!.userId;
      
      const test = await testService.getTest(String(testId), userId);
      
      res.json(successResponse(test));
    } catch (error) {
      next(error);
    }
  }

  async saveAnswer(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const { questionId, selectedAnswer, markedForReview, timeSpent } = req.body;
      const userId = req.user!.userId;
      
      await testService.saveAnswer(String(testId), userId, {
        questionId,
        selectedAnswer,
        markedForReview,
        timeSpent,
      });
      
      res.json(successResponse(null, 'Answer saved'));
    } catch (error) {
      next(error);
    }
  }

  async submitTest(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const userId = req.user!.userId;
      const { answers } = req.body as { answers?: Record<string, string> };
      
      const result = await testService.submitTest(String(testId), userId, answers);

      // Notify clients subscribed to the global leaderboard room
      if (result?.status === 'COMPLETED') {
        socketService.emitGlobalLeaderboardUpdate([]);
      }

      res.json(successResponse(result, 'Test submitted'));
    } catch (error) {
      next(error);
    }
  }

  async recordViolation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const { violationType } = req.body;
      const userId = req.user!.userId;
      
      const result = await testService.recordViolation(String(testId), userId, violationType);
      
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getUserTests(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const limit = parseInt(req.query.limit as string) || 10;
      
      const tests = await testService.getUserTests(userId, limit);
      
      res.json(successResponse(tests));
    } catch (error) {
      next(error);
    }
  }
}

export const testController = new TestController();
