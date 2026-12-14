import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { adminService } from '../services/adminService.js';
import { successResponse } from '../utils/response.js';
import { AuthorizationError } from '../utils/errors.js';

export class AdminController {
  private requireAdmin(req: AuthRequest) {
    if (req.user?.role !== 'ADMIN') {
      throw new AuthorizationError('Admin access required');
    }
  }

  async getPlatformStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const stats = await adminService.getPlatformStats();
      res.json(successResponse(stats));
    } catch (error) { next(error); }
  }

  async getUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const { search, role } = req.query;
      const users = await adminService.getUsers(search as string, role as string);
      res.json(successResponse(users));
    } catch (error) { next(error); }
  }

  async getTests(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const { status, flagged } = req.query;
      const tests = await adminService.getTests({
        status: status as string | undefined,
        flagged: flagged === 'true',
      });
      res.json(successResponse(tests));
    } catch (error) { next(error); }
  }

  async blockUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const userId = String(req.params.userId);
      await adminService.blockUser(userId);
      res.json(successResponse(null, 'User blocked'));
    } catch (error) { next(error); }
  }

  async unblockUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const userId = String(req.params.userId);
      await adminService.unblockUser(userId);
      res.json(successResponse(null, 'User unblocked'));
    } catch (error) { next(error); }
  }

  async deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const userId = String(req.params.userId);
      await adminService.deleteUser(userId);
      res.json(successResponse(null, 'User deleted'));
    } catch (error) { next(error); }
  }

  async changeUserRole(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const userId = String(req.params.userId);
      const { role } = req.body;
      const user = await adminService.changeUserRole(userId, role);
      res.json(successResponse(user, 'Role updated'));
    } catch (error) { next(error); }
  }

  async getQuestions(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const { subjectId, chapterId, difficulty, unitId, topicId, unclassified } = req.query;
      const questions = await adminService.getQuestions({
        subjectId: subjectId as string | undefined,
        chapterId: chapterId as string | undefined,
        difficulty: difficulty as string | undefined,
        unitId: unitId as string | undefined,
        topicId: topicId as string | undefined,
        unclassified: unclassified === 'true',
      });
      res.json(successResponse(questions));
    } catch (error) { next(error); }
  }

  async getLessonsForClassification(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const { subjectId, chapterId, topicId, unclassified } = req.query;
      const lessons = await adminService.getLessonsForClassification({
        subjectId: subjectId as string | undefined,
        chapterId: chapterId as string | undefined,
        topicId: topicId as string | undefined,
        unclassified: unclassified === 'true',
      });
      res.json(successResponse(lessons));
    } catch (error) { next(error); }
  }

  async setLessonTopic(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const { topicId, topicOrderIndex } = req.body as { topicId: string | null; topicOrderIndex?: number };
      const lesson = await adminService.setLessonTopic(String(req.params.lessonId), topicId, topicOrderIndex);
      res.json(successResponse(lesson, 'Lesson Topic assignment updated'));
    } catch (error) { next(error); }
  }

  async createQuestion(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const question = await adminService.createQuestion(req.body);
      res.status(201).json(successResponse(question, 'Question created'));
    } catch (error) { next(error); }
  }

  async updateQuestion(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const questionId = String(req.params.questionId);
      const question = await adminService.updateQuestion(questionId, req.body);
      res.json(successResponse(question, 'Question updated'));
    } catch (error) { next(error); }
  }

  async deleteQuestion(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const questionId = String(req.params.questionId);
      await adminService.deleteQuestion(questionId);
      res.json(successResponse(null, 'Question deleted'));
    } catch (error) { next(error); }
  }

  async getSubjectsWithStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const subjects = await adminService.getSubjectsWithStats();
      res.json(successResponse(subjects));
    } catch (error) { next(error); }
  }

  async getChaptersBySubject(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      this.requireAdmin(req);
      const subjectId = String(req.params.subjectId);
      const chapters = await adminService.getChaptersBySubject(subjectId);
      res.json(successResponse(chapters));
    } catch (error) { next(error); }
  }
}

export const adminController = new AdminController();
