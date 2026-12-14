import { prisma } from '../config/database.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
import { socketService } from './socketService.js';
import { notificationService } from './notificationService.js';

function generateCode(prefix: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = prefix + '-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export class TeacherService {
  // Classes
  async createClass(teacherId: string, name: string, subject?: string, description?: string) {
    const code = generateCode('CLS');
    
    const classData = await prisma.class.create({
      data: {
        teacherId,
        name,
        code,
        subject,
        description,
      },
      include: {
        _count: {
          select: { students: true },
        },
      },
    });

    logger.info('Class created', { classId: classData.id, teacherId });
    return classData;
  }

  async getTeacherClasses(teacherId: string) {
    return prisma.class.findMany({
      where: { teacherId },
      include: {
        _count: {
          select: { students: true, teacherTests: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getClassById(classId: string, teacherId: string) {
    const classData = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        students: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
                college: true,
              },
            },
          },
        },
        teacherTests: {
          select: {
            id: true,
            title: true,
            code: true,
            status: true,
            createdAt: true,
          },
        },
        _count: {
          select: { students: true, teacherTests: true },
        },
      },
    });

    if (!classData) {
      throw new NotFoundError('Class');
    }

    if (classData.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized to access this class');
    }

    return classData;
  }

  async addStudentToClass(classId: string, studentId: string, teacherId: string) {
    // Verify teacher owns the class
    const classData = await prisma.class.findUnique({
      where: { id: classId },
      select: { teacherId: true },
    });

    if (!classData) {
      throw new NotFoundError('Class');
    }

    if (classData.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    // Add student
    await prisma.classStudent.create({
      data: {
        classId,
        studentId,
      },
    });

    logger.info('Student added to class', { classId, studentId });
  }

  async joinClassByCode(code: string, studentId: string) {
    const classData = await prisma.class.findUnique({
      where: { code },
      include: {
        teacher: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!classData) {
      throw new NotFoundError('Class with this code');
    }

    // Check if already enrolled
    const existing = await prisma.classStudent.findUnique({
      where: {
        classId_studentId: {
          classId: classData.id,
          studentId,
        },
      },
    });

    if (existing) {
      throw new ValidationError('Already enrolled in this class');
    }

    // Enroll student
    await prisma.classStudent.create({
      data: {
        classId: classData.id,
        studentId,
      },
    });

    logger.info('Student joined class', { classId: classData.id, studentId });
    return classData;
  }

  // Tests
  async createTest(teacherId: string, testData: any) {
    const code = generateCode('TST');
    
    const { title, subject, duration, totalMarks, classId, questions, startDate, endDate, isScheduled } = testData;

    const test = await prisma.teacherTest.create({
      data: {
        teacherId,
        classId,
        title,
        code,
        subject,
        duration,
        totalMarks,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        isScheduled: isScheduled || false,
        status: 'ACTIVE',
        questions: {
          create: questions.map((q: any, index: number) => ({
            questionText: q.text,
            optionA: q.options[0],
            optionB: q.options[1],
            optionC: q.options[2],
            optionD: q.options[3],
            correctAnswer: ['A', 'B', 'C', 'D'][q.correctAnswer],
            marks: q.marks || 1,
            orderIndex: index,
          })),
        },
      },
      include: {
        questions: true,
        class: {
          select: {
            name: true,
          },
        },
      },
    });

    logger.info('Test created', { testId: test.id, teacherId });
    if (classId && test.class) {
      const classStudents = await prisma.classStudent.findMany({ where: { classId }, select: { studentId: true } });
      await Promise.all(classStudents.map(({ studentId }) => notificationService.push(studentId, {
        category: 'classUpdates',
        title: 'New class test available',
        message: `“${test.title}” is now available in ${test.class!.name}.`,
        type: 'INFO',
        icon: '📝',
      })));
    }
    return test;
  }

  async getTeacherTests(teacherId: string) {
    return prisma.teacherTest.findMany({
      where: { teacherId },
      include: {
        class: {
          select: {
            name: true,
          },
        },
        _count: {
          select: { questions: true, submissions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTestById(testId: string, teacherId: string) {
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
        },
        class: {
          select: {
            name: true,
          },
        },
        _count: {
          select: { submissions: true },
        },
      },
    });

    if (!test) {
      throw new NotFoundError('Test');
    }

    if (test.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    return test;
  }

  async updateTest(testId: string, teacherId: string, updates: any) {
    // Verify ownership
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      select: { teacherId: true },
    });

    if (!test) {
      throw new NotFoundError('Test');
    }

    if (test.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    return prisma.teacherTest.update({
      where: { id: testId },
      data: updates,
    });
  }

  async deleteTest(testId: string, teacherId: string) {
    // Verify ownership
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      select: { teacherId: true },
    });

    if (!test) {
      throw new NotFoundError('Test');
    }

    if (test.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    await prisma.teacherTest.delete({
      where: { id: testId },
    });

    logger.info('Test deleted', { testId, teacherId });
  }

  // Submissions
  async getTestSubmissions(testId: string, teacherId: string) {
    // Verify ownership
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      select: { teacherId: true },
    });

    if (!test) {
      throw new NotFoundError('Test');
    }

    if (test.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    return prisma.testSubmission.findMany({
      where: { testId },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async gradeSubmission(submissionId: string, teacherId: string, score: number, feedback?: string) {
    const submission = await prisma.testSubmission.findUnique({
      where: { id: submissionId },
      include: {
        test: {
          select: { teacherId: true, title: true },
        },
      },
    });

    if (!submission) {
      throw new NotFoundError('Submission');
    }

    if (submission.test.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    const updated = await prisma.testSubmission.update({
      where: { id: submissionId },
      data: {
        score,
        feedback,
        isGraded: true,
      },
    });

    // Emit real-time notification to student
    socketService.emitTestGraded(submission.studentId, {
      id: updated.id,
      testTitle: submission.test.title,
      score: updated.score,
      totalMarks: updated.totalMarks,
      feedback: updated.feedback,
    });

    // Push notification to student
    await notificationService.push(submission.studentId, {
      category: 'testActivity',
      title: 'Test Graded',
      message: `Your test "${submission.test.title}" has been graded. Score: ${score}/${updated.totalMarks}`,
      type: 'SUCCESS',
      icon: '✅',
    });

    return updated;
  }

  // Students
  async getClassStudents(classId: string, teacherId: string) {
    const classData = await prisma.class.findUnique({
      where: { id: classId },
      select: { teacherId: true },
    });

    if (!classData) {
      throw new NotFoundError('Class');
    }

    if (classData.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    return prisma.classStudent.findMany({
      where: { classId },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            college: true,
          },
        },
      },
    });
  }

  async getStudentProgress(studentId: string, teacherId: string) {
    // Get all submissions for tests created by this teacher
    const submissions = await prisma.testSubmission.findMany({
      where: {
        studentId,
        test: {
          teacherId,
        },
      },
      include: {
        test: {
          select: {
            title: true,
            totalMarks: true,
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });

    return submissions;
  }

  // Materials
  async createMaterial(teacherId: string, materialData: any) {
    const { title, description, content, fileUrl, fileName, type, classId, category } = materialData;

    const material = await prisma.material.create({
      data: {
        teacherId,
        classId,
        title,
        description,
        content,
        fileUrl,
        fileName,
        type,
        category: category || 'NOTE',
      },
      include: {
        class: { select: { name: true } },
      },
    });

    if (classId && material.class) {
      const classStudents = await prisma.classStudent.findMany({
        where: { classId },
        select: { studentId: true },
      });
      await Promise.all(
        classStudents.map(({ studentId }) =>
          notificationService.push(studentId, {
            category: 'classUpdates',
            title: 'New Study Material',
            message: `"${material.title}" was shared in ${material.class!.name}.`,
            type: 'INFO',
            icon: '📚',
          }),
        ),
      ).catch((err) => logger.error('Failed to send material notifications', { err }));
    }

    return material;
  }

  async getMaterials(teacherId: string, classId?: string, category?: string) {
    return prisma.material.findMany({
      where: {
        teacherId,
        ...(classId && { classId }),
        ...(category && { category: category as any }),
      },
      include: {
        class: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteMaterial(materialId: string, teacherId: string) {
    const material = await prisma.material.findUnique({ where: { id: materialId } });
    if (!material) throw new NotFoundError('Material');
    if (material.teacherId !== teacherId) throw new AuthorizationError('Not authorized');
    await prisma.material.delete({ where: { id: materialId } });
  }

  async deleteClass(classId: string, teacherId: string) {
    const classData = await prisma.class.findUnique({ where: { id: classId } });
    if (!classData) throw new NotFoundError('Class');
    if (classData.teacherId !== teacherId) throw new AuthorizationError('Not authorized');
    await prisma.class.delete({ where: { id: classId } });
    logger.info('Class deleted', { classId, teacherId });
  }

  // Aggregated teacher analytics across all classes/tests
  async getTeacherAnalytics(teacherId: string) {
    const [classes, tests, submissions] = await Promise.all([
      prisma.class.findMany({
        where: { teacherId },
        include: { _count: { select: { students: true } } },
      }),
      prisma.teacherTest.findMany({
        where: { teacherId },
        include: { _count: { select: { submissions: true } } },
      }),
      prisma.testSubmission.findMany({
        where: { test: { teacherId } },
        select: { score: true, totalMarks: true, submittedAt: true, student: { select: { name: true, id: true } } },
      }),
    ]);

    const totalStudents = classes.reduce((sum, c) => sum + c._count.students, 0);
    const totalTests = tests.length;
    const totalSubmissions = submissions.length;
    const avgScore = totalSubmissions > 0
      ? Math.round(submissions.reduce((sum, s) => sum + Number(s.score || 0), 0) / totalSubmissions)
      : 0;

    // Score distribution
    const excellent = submissions.filter(s => Number(s.score || 0) >= 80).length;
    const good = submissions.filter(s => Number(s.score || 0) >= 60 && Number(s.score || 0) < 80).length;
    const needHelp = submissions.filter(s => Number(s.score || 0) < 60).length;

    // Top performers (students with highest avg score)
    const studentScores: Record<string, { name: string; scores: number[] }> = {};
    for (const sub of submissions) {
      const id = sub.student.id;
      if (!studentScores[id]) studentScores[id] = { name: sub.student.name, scores: [] };
      studentScores[id].scores.push(Number(sub.score || 0));
    }
    const topPerformers = Object.entries(studentScores)
      .map(([id, data]) => ({
        id,
        name: data.name,
        avgScore: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
        testsCompleted: data.scores.length,
      }))
      .sort((a, b) => b.avgScore - a.avgScore)
      .slice(0, 5);

    // Students needing attention (avg score < 60)
    const needingAttention = Object.entries(studentScores)
      .map(([id, data]) => ({
        id,
        name: data.name,
        avgScore: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
        testsCompleted: data.scores.length,
      }))
      .filter(s => s.avgScore < 60)
      .sort((a, b) => a.avgScore - b.avgScore)
      .slice(0, 5);

    // Weekly submission trend (last 6 weeks)
    const weeklyTrend = Array.from({ length: 6 }, (_, i) => {
      const weekStart = new Date(Date.now() - (5 - i) * 7 * 24 * 60 * 60 * 1000);
      const weekEnd = new Date(Date.now() - (4 - i) * 7 * 24 * 60 * 60 * 1000);
      const count = submissions.filter(s => {
        const d = new Date(s.submittedAt);
        return d >= weekStart && d < weekEnd;
      }).length;
      const avgWeekScore = submissions
        .filter(s => { const d = new Date(s.submittedAt); return d >= weekStart && d < weekEnd; })
        .reduce((sum, s, _, arr) => sum + Number(s.score || 0) / arr.length, 0);
      return { week: `Week ${i + 1}`, submissions: count, avgScore: Math.round(avgWeekScore) };
    });

    return {
      totalStudents,
      totalTests,
      totalSubmissions,
      avgScore,
      completionRate: totalTests > 0 && totalStudents > 0
        ? Math.round((totalSubmissions / (totalTests * totalStudents)) * 100)
        : 0,
      scoreDistribution: { excellent, good, needHelp },
      topPerformers,
      needingAttention,
      weeklyTrend,
    };
  }

  async getClassAnalytics(classId: string, teacherId: string) {
    const classData = await prisma.class.findUnique({
      where: { id: classId },
      select: { teacherId: true },
    });

    if (!classData) {
      throw new NotFoundError('Class');
    }

    if (classData.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    // Get all submissions for tests in this class
    const submissions = await prisma.testSubmission.findMany({
      where: {
        test: {
          classId,
        },
      },
      include: {
        test: {
          select: {
            title: true,
          },
        },
        student: {
          select: {
            name: true,
          },
        },
      },
    });

    const totalSubmissions = submissions.length;
    const avgScore = submissions.length > 0
      ? submissions.reduce((sum, s) => sum + Number(s.score || 0), 0) / submissions.length
      : 0;

    return {
      totalSubmissions,
      avgScore,
      submissions,
    };
  }

  async getTestAnalytics(testId: string, teacherId: string) {
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      select: { teacherId: true },
    });

    if (!test) {
      throw new NotFoundError('Test');
    }

    if (test.teacherId !== teacherId) {
      throw new AuthorizationError('Not authorized');
    }

    const submissions = await prisma.testSubmission.findMany({
      where: { testId },
      include: {
        student: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    const totalSubmissions = submissions.length;
    const avgScore = submissions.length > 0
      ? submissions.reduce((sum, s) => sum + Number(s.score || 0), 0) / submissions.length
      : 0;

    const scoreDistribution = {
      '0-25': submissions.filter(s => Number(s.score || 0) <= 25).length,
      '26-50': submissions.filter(s => Number(s.score || 0) > 25 && Number(s.score || 0) <= 50).length,
      '51-75': submissions.filter(s => Number(s.score || 0) > 50 && Number(s.score || 0) <= 75).length,
      '76-100': submissions.filter(s => Number(s.score || 0) > 75).length,
    };

    return {
      totalSubmissions,
      avgScore,
      scoreDistribution,
      submissions,
    };
  }
}

export const teacherService = new TeacherService();
