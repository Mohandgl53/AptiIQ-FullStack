import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { teacherService } from '../services/teacherService.js';
import { successResponse } from '../utils/response.js';

export class TeacherController {
  // Classes
  async createClass(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const teacherId = req.user!.userId;
      const { name, subject, description } = req.body;
      
      const classData = await teacherService.createClass(teacherId, name, subject, description);
      
      res.status(201).json(successResponse(classData, 'Class created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getClasses(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const teacherId = req.user!.userId;
      const classes = await teacherService.getTeacherClasses(teacherId);
      
      res.json(successResponse(classes));
    } catch (error) {
      next(error);
    }
  }

  async getClassById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const teacherId = req.user!.userId;
      
      const classData = await teacherService.getClassById(String(classId), teacherId);
      
      res.json(successResponse(classData));
    } catch (error) {
      next(error);
    }
  }

  async addStudentToClass(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const { studentId } = req.body;
      const teacherId = req.user!.userId;
      
      await teacherService.addStudentToClass(String(classId), studentId, teacherId);
      
      res.json(successResponse(null, 'Student added to class'));
    } catch (error) {
      next(error);
    }
  }

  async joinClassByCode(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { code } = req.body;
      const studentId = req.user!.userId;
      
      const classData = await teacherService.joinClassByCode(code, studentId);
      
      res.json(successResponse(classData, 'Joined class successfully'));
    } catch (error) {
      next(error);
    }
  }

  // Tests
  async createTest(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const teacherId = req.user!.userId;
      const testData = req.body;
      
      const test = await teacherService.createTest(teacherId, testData);
      
      res.status(201).json(successResponse(test, 'Test created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getTests(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const teacherId = req.user!.userId;
      const tests = await teacherService.getTeacherTests(teacherId);
      
      res.json(successResponse(tests));
    } catch (error) {
      next(error);
    }
  }

  async getTestById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const teacherId = req.user!.userId;
      
      const test = await teacherService.getTestById(String(testId), teacherId);
      
      res.json(successResponse(test));
    } catch (error) {
      next(error);
    }
  }

  async updateTest(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const teacherId = req.user!.userId;
      const updates = req.body;
      
      const test = await teacherService.updateTest(String(testId), teacherId, updates);
      
      res.json(successResponse(test, 'Test updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async deleteTest(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const teacherId = req.user!.userId;
      
      await teacherService.deleteTest(String(testId), teacherId);
      
      res.json(successResponse(null, 'Test deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  // Submissions
  async getTestSubmissions(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const teacherId = req.user!.userId;
      
      const submissions = await teacherService.getTestSubmissions(String(testId), teacherId);
      
      res.json(successResponse(submissions));
    } catch (error) {
      next(error);
    }
  }

  async gradeSubmission(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { submissionId } = req.params;
      const { score, feedback } = req.body;
      const teacherId = req.user!.userId;
      
      const submission = await teacherService.gradeSubmission(
        String(submissionId),
        teacherId,
        score,
        feedback
      );
      
      res.json(successResponse(submission, 'Submission graded successfully'));
    } catch (error) {
      next(error);
    }
  }

  // Students
  async getClassStudents(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const teacherId = req.user!.userId;
      
      const students = await teacherService.getClassStudents(String(classId), teacherId);
      
      res.json(successResponse(students));
    } catch (error) {
      next(error);
    }
  }

  async getStudentProgress(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { studentId } = req.params;
      const teacherId = req.user!.userId;
      
      const progress = await teacherService.getStudentProgress(String(studentId), teacherId);
      
      res.json(successResponse(progress));
    } catch (error) {
      next(error);
    }
  }

  // Materials
  async createMaterial(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const teacherId = req.user!.userId;
      const materialData = req.body;
      
      const material = await teacherService.createMaterial(teacherId, materialData);
      
      res.status(201).json(successResponse(material, 'Material created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getMaterials(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const teacherId = req.user!.userId;
      const { classId, category } = req.query;
      const materials = await teacherService.getMaterials(teacherId, classId as string, category as string);
      res.json(successResponse(materials));
    } catch (error) {
      next(error);
    }
  }

  async deleteMaterial(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const materialId = String(req.params.materialId);
      const teacherId = req.user!.userId;
      await teacherService.deleteMaterial(materialId, teacherId);
      res.json(successResponse(null, 'Material deleted'));
    } catch (error) {
      next(error);
    }
  }

  async deleteClass(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const classId = String(req.params.classId);
      const teacherId = req.user!.userId;
      await teacherService.deleteClass(classId, teacherId);
      res.json(successResponse(null, 'Class deleted'));
    } catch (error) {
      next(error);
    }
  }

  async getTeacherAnalytics(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const teacherId = req.user!.userId;
      const analytics = await teacherService.getTeacherAnalytics(teacherId);
      res.json(successResponse(analytics));
    } catch (error) {
      next(error);
    }
  }

  // Analytics
  async getClassAnalytics(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { classId } = req.params;
      const teacherId = req.user!.userId;
      
      const analytics = await teacherService.getClassAnalytics(String(classId), teacherId);
      
      res.json(successResponse(analytics));
    } catch (error) {
      next(error);
    }
  }

  async getTestAnalytics(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { testId } = req.params;
      const teacherId = req.user!.userId;
      
      const analytics = await teacherService.getTestAnalytics(String(testId), teacherId);
      
      res.json(successResponse(analytics));
    } catch (error) {
      next(error);
    }
  }
}

export const teacherController = new TeacherController();
