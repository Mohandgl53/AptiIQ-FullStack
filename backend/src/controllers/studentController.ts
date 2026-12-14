import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { studentService } from '../services/studentService.js';
import { successResponse } from '../utils/response.js';

export class StudentController {
  async joinClassByCode(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { code } = req.body;
      const studentId = req.user!.userId;
      const classData = await studentService.joinClassByCode(code, studentId);
      res.json(successResponse(classData, 'Joined class successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getMyClasses(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const studentId = req.user!.userId;
      const classes = await studentService.getMyClasses(studentId);
      res.json(successResponse(classes));
    } catch (error) {
      next(error);
    }
  }

  async getClassById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const studentId = req.user!.userId;
      const classData = await studentService.getClassById(String(classId), studentId);
      res.json(successResponse(classData));
    } catch (error) {
      next(error);
    }
  }

  async getClassTests(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const studentId = req.user!.userId;
      const tests = await studentService.getClassTests(String(classId), studentId);
      res.json(successResponse(tests));
    } catch (error) {
      next(error);
    }
  }

  async getClassMaterials(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const studentId = req.user!.userId;
      const materials = await studentService.getClassMaterials(String(classId), studentId);
      res.json(successResponse(materials));
    } catch (error) {
      next(error);
    }
  }

  async submitTeacherTest(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const { answers, violationCount, autoSubmitted, violations } = req.body;
      const studentId = req.user!.userId;
      const result = await studentService.submitTeacherTest(String(testId), studentId, answers, {
        violationCount,
        autoSubmitted,
        violations,
      });
      res.json(successResponse(result, 'Test submitted successfully'));
    } catch (error) {
      next(error);
    }
  }

  async recordTeacherTestViolation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const { violationType } = req.body;
      const studentId = req.user!.userId;
      const result = await studentService.recordTeacherTestViolation(String(testId), studentId, violationType);
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getTestResult(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const studentId = req.user!.userId;
      const result = await studentService.getTestResult(String(testId), studentId);
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getTeacherTestQuestions(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const studentId = req.user!.userId;
      const test = await studentService.getTeacherTestQuestions(String(testId), studentId);
      res.json(successResponse(test));
    } catch (error) {
      next(error);
    }
  }

  async leaveClass(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const studentId = req.user!.userId;
      await studentService.leaveClass(String(classId), studentId);
      res.json(successResponse(null, 'Left class successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getDashboard(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const studentId = req.user!.userId;
      const dashboard = await studentService.getDashboard(studentId);
      res.json(successResponse(dashboard));
    } catch (error) {
      next(error);
    }
  }
}

export const studentController = new StudentController();
