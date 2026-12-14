import { prisma } from '../config/database.js';
import { NotFoundError, ConflictError, AuthorizationError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
import { badgeService } from './badgeService.js';
import { socketService } from './socketService.js';
import { notificationService } from './notificationService.js';

export class StudentService {
  async joinClassByCode(code: string, studentId: string) {
    const classData = await prisma.class.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        teacher: { select: { id: true, name: true, email: true } },
        _count: { select: { students: true, teacherTests: true } },
      },
    });

    if (!classData) throw new NotFoundError('Class');

    // Check if already enrolled
    const existing = await prisma.classStudent.findUnique({
      where: { classId_studentId: { classId: classData.id, studentId } },
    });
    if (existing) throw new ConflictError('You have already joined this class');

    await prisma.classStudent.create({
      data: { classId: classData.id, studentId },
    });

    logger.info('Student joined class', { studentId, classId: classData.id });

    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { name: true },
    });

    await Promise.all([
      notificationService.push(classData.teacher.id, {
        category: 'classUpdates',
        title: 'New Student Joined',
        message: `${student?.name || 'A student'} joined "${classData.name}" (${classData.subject}).`,
        type: 'INFO',
        icon: '👋',
      }),
      notificationService.push(studentId, {
        category: 'classUpdates',
        title: 'Class Joined',
        message: `You are now enrolled in "${classData.name}" by ${classData.teacher.name}.`,
        type: 'SUCCESS',
        icon: '🏫',
      }),
    ]).catch((err) => logger.error('Failed to send class join notifications', { err }));

    return {
      id: classData.id,
      name: classData.name,
      subject: classData.subject,
      code: classData.code,
      description: classData.description,
      teacherName: classData.teacher.name,
      joinedAt: new Date().toISOString(),
      testsAvailable: classData._count.teacherTests,
    };
  }

  async getMyClasses(studentId: string) {
    const enrollments = await prisma.classStudent.findMany({
      where: { studentId },
      include: {
        class: {
          include: {
            teacher: { select: { name: true, email: true } },
            _count: {
              select: {
                teacherTests: true,
                materials: true,
              },
            },
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });

    return enrollments.map((e) => ({
      id: e.class.id,
      name: e.class.name,
      subject: e.class.subject,
      code: e.class.code,
      description: e.class.description,
      teacherName: e.class.teacher.name,
      joinedAt: e.joinedAt.toISOString(),
      testsAvailable: e.class._count.teacherTests,
      notesCount: e.class._count.materials,
    }));
  }

  async getClassById(classId: string, studentId: string) {
    // Verify student is enrolled
    const enrollment = await prisma.classStudent.findUnique({
      where: { classId_studentId: { classId, studentId } },
    });
    if (!enrollment) throw new AuthorizationError('You are not enrolled in this class');

    const classData = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        teacher: { select: { name: true, email: true } },
        _count: {
          select: { students: true, teacherTests: true, materials: true },
        },
      },
    });

    if (!classData) throw new NotFoundError('Class');

    return {
      id: classData.id,
      name: classData.name,
      subject: classData.subject,
      code: classData.code,
      description: classData.description,
      teacherName: classData.teacher.name,
      teacherEmail: classData.teacher.email,
      studentsCount: classData._count.students,
      testsCount: classData._count.teacherTests,
      materialsCount: classData._count.materials,
      joinedAt: enrollment.joinedAt.toISOString(),
    };
  }

  async getClassTests(classId: string, studentId: string) {
    // Verify student is enrolled
    const enrollment = await prisma.classStudent.findUnique({
      where: { classId_studentId: { classId, studentId } },
    });
    if (!enrollment) throw new AuthorizationError('You are not enrolled in this class');

    const tests = await prisma.teacherTest.findMany({
      where: { classId },
      include: {
        _count: { select: { questions: true } },
        submissions: {
          where: { studentId },
          select: { id: true, score: true, submittedAt: true, isGraded: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();

    return tests.map((t) => {
      const submission = t.submissions[0] || null;
      const isAvailable = !t.isScheduled || (
        t.startDate && t.endDate &&
        now >= t.startDate && now <= t.endDate
      );

      return {
        id: t.id,
        title: t.title,
        code: t.code,
        subject: t.subject,
        duration: t.duration,
        totalMarks: t.totalMarks,
        questionsCount: t._count.questions,
        isScheduled: t.isScheduled,
        startDate: t.startDate?.toISOString() || null,
        endDate: t.endDate?.toISOString() || null,
        status: t.status,
        isAvailable,
        submission: submission
          ? {
              id: submission.id,
              score: Number(submission.score || 0),
              submittedAt: submission.submittedAt.toISOString(),
              isGraded: submission.isGraded,
            }
          : null,
      };
    });
  }

  async getClassMaterials(classId: string, studentId: string) {
    // Verify student is enrolled
    const enrollment = await prisma.classStudent.findUnique({
      where: { classId_studentId: { classId, studentId } },
    });
    if (!enrollment) throw new AuthorizationError('You are not enrolled in this class');

    const materials = await prisma.material.findMany({
      where: { classId },
      include: {
        teacher: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return materials.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      content: m.content,
      fileUrl: m.fileUrl,
      fileName: m.fileName,
      type: m.type,
      category: m.category,
      teacherName: m.teacher.name,
      createdAt: m.createdAt.toISOString(),
    }));
  }

  async submitTeacherTest(
    testId: string,
    studentId: string,
    answers: Record<string, string>,
    violationMeta?: { violationCount?: number; autoSubmitted?: boolean; violations?: Array<{ type: string; timestamp?: string }> }
  ) {
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      include: {
        questions: true,
        class: {
          include: {
            students: { where: { studentId } },
          },
        },
      },
    });

    if (!test) throw new NotFoundError('Test');

    // Verify student is enrolled in the class
    if (test.classId && test.class && test.class.students.length === 0) {
      throw new AuthorizationError('You are not enrolled in this class');
    }

    // Check if already submitted
    const existing = await prisma.testSubmission.findUnique({
      where: { testId_studentId: { testId, studentId } },
    });
    if (existing) throw new ConflictError('You have already submitted this test');

    // Check availability
    const now = new Date();
    if (test.isScheduled && test.startDate && test.endDate) {
      if (now < test.startDate) throw new AuthorizationError('Test has not started yet');
      if (now > test.endDate) throw new AuthorizationError('Test has ended');
    }

    // Auto-grade: calculate score
    let correctCount = 0;
    const answerMap: Record<string, { selected: string; correct: string; isCorrect: boolean }> = {};

    for (const question of test.questions) {
      const selected = answers[question.id];
      const isCorrect = selected === question.correctAnswer;
      if (isCorrect) correctCount++;
      answerMap[question.id] = {
        selected: selected || '',
        correct: question.correctAnswer,
        isCorrect,
      };
    }

    const totalQuestions = test.questions.length;
    const score = totalQuestions > 0
      ? (correctCount / totalQuestions) * test.totalMarks
      : 0;

    const submission = await prisma.testSubmission.create({
      data: {
        testId,
        studentId,
        score,
        totalMarks: test.totalMarks,
        answers: answerMap,
        isGraded: true, // Auto-graded for MCQ
        violationCount: violationMeta?.violationCount ?? 0,
        autoSubmitted: violationMeta?.autoSubmitted ?? false,
        ...(violationMeta?.violations ? { violations: violationMeta.violations } : {}),
      },
    });

    logger.info('Teacher test submitted', { testId, studentId, score });

    // Emit real-time notification to teacher
    socketService.emitTestSubmission(test.teacherId, {
      id: submission.id,
      studentId,
      testId,
      testTitle: test.title,
      score: Number(submission.score),
      totalMarks: submission.totalMarks,
      submittedAt: submission.submittedAt.toISOString(),
    });

    // Push notification to teacher
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { name: true },
    });
    await notificationService.push(test.teacherId, {
      category: 'testActivity',
      title: 'New Test Submission',
      message: `${student?.name || 'A student'} submitted "${test.title}". Score: ${Math.round((correctCount / totalQuestions) * 100)}%`,
      type: 'INFO',
      icon: '📝',
    });

    // Award badges and update streak
    const scorePct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    badgeService.onActivity(studentId, { score: scorePct })
      .then(({ newBadges }) => Promise.all(newBadges.map((name) => notificationService.push(studentId, {
        title: 'Badge earned', message: `You earned the "${name}" badge.`, type: 'ACHIEVEMENT', category: 'achievements', icon: '🏅',
      }))))
      .catch(err => logger.error('Badge/streak update failed after teacher test submit', { err }));

    return {
      id: submission.id,
      score: Number(submission.score),
      totalMarks: submission.totalMarks,
      correctAnswers: correctCount,
      totalQuestions,
      percentage: totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0,
      answers: answerMap,
      submittedAt: submission.submittedAt.toISOString(),
    };
  }

  async recordTeacherTestViolation(testId: string, studentId: string, violationType: string) {
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      select: {
        id: true,
        classId: true,
        class: { select: { students: { where: { studentId }, select: { id: true } } } },
      },
    });
    if (!test) throw new NotFoundError('Test');
    if (test.classId && test.class && test.class.students.length === 0) {
      throw new AuthorizationError('You are not enrolled in this class');
    }
    logger.warn('Teacher test violation recorded', { testId, studentId, violationType });
    return { recorded: true, violationType };
  }

  async getTestResult(testId: string, studentId: string) {
    const submission = await prisma.testSubmission.findUnique({
      where: { testId_studentId: { testId, studentId } },
      include: {
        test: {
          include: {
            questions: true,
          },
        },
      },
    });

    if (!submission) throw new NotFoundError('Submission');

    return {
      id: submission.id,
      testId: submission.testId,
      testTitle: submission.test.title,
      score: Number(submission.score),
      totalMarks: submission.totalMarks,
      isGraded: submission.isGraded,
      feedback: submission.feedback,
      answers: submission.answers,
      submittedAt: submission.submittedAt.toISOString(),
      questions: submission.test.questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctAnswer: q.correctAnswer,
        marks: q.marks,
      })),
    };
  }

  async getTeacherTestQuestions(testId: string, studentId: string) {
    // Verify student is enrolled in the class this test belongs to
    const test = await prisma.teacherTest.findUnique({
      where: { id: testId },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
          select: {
            id: true,
            questionText: true,
            optionA: true,
            optionB: true,
            optionC: true,
            optionD: true,
            marks: true,
            orderIndex: true,
          },
        },
      },
    });

    if (!test) throw new NotFoundError('Test');

    // Verify student is enrolled in the class (if test has a class)
    if (test.classId) {
      const enrollment = await prisma.classStudent.findUnique({
        where: { classId_studentId: { classId: test.classId, studentId } },
      });
      if (!enrollment) throw new AuthorizationError('You are not enrolled in this class');
    }

    // Check availability
    const now = new Date();
    if (test.isScheduled && test.startDate && test.endDate) {
      if (now < test.startDate) throw new AuthorizationError('Test has not started yet');
      if (now > test.endDate) throw new AuthorizationError('Test has ended');
    }

    return {
      id: test.id,
      title: test.title,
      subject: test.subject,
      duration: test.duration,
      totalMarks: test.totalMarks,
      questions: test.questions,
    };
  }

  async leaveClass(classId: string, studentId: string) {
    const enrollment = await prisma.classStudent.findUnique({
      where: { classId_studentId: { classId, studentId } },
    });
    if (!enrollment) throw new NotFoundError('Class enrollment');

    await prisma.classStudent.delete({
      where: { classId_studentId: { classId, studentId } },
    });

    logger.info('Student left class', { studentId, classId });
  }

  async getDashboard(studentId: string) {
    const [user, recentTests, teacherSubmissions, lessonProgress, enrolledClasses] = await Promise.all([
      prisma.user.findUnique({
        where: { id: studentId },
        select: { currentStreak: true, longestStreak: true, name: true },
      }),
      prisma.test.findMany({
        where: { userId: studentId, status: 'COMPLETED' },
        orderBy: { completedAt: 'desc' },
        take: 10,
        // The shared local database may still be on the pre-curriculum schema.
        // Explicitly selecting the legacy fields avoids Prisma's default
        // "all scalar fields" selection requesting tests.scope_type early.
        select: {
          id: true,
          testType: true,
          score: true,
          startedAt: true,
          completedAt: true,
          subjectId: true,
          subject: { select: { name: true } },
        },
      }),
      prisma.testSubmission.findMany({
        where: { studentId },
        orderBy: { submittedAt: 'desc' },
        take: 10,
        include: { test: { select: { title: true, subject: true } } },
      }),
      prisma.lessonProgress.count({
        where: { userId: studentId, completed: true },
      }),
      prisma.classStudent.count({ where: { studentId } }),
    ]);

    const totalSelfTests = recentTests.length;
    const totalTeacherTests = teacherSubmissions.length;
    const totalTests = totalSelfTests + totalTeacherTests;

    const selfAvg = totalSelfTests > 0
      ? recentTests.reduce((sum, t) => sum + Number(t.score || 0), 0) / totalSelfTests
      : 0;
    const teacherAvg = totalTeacherTests > 0
      ? teacherSubmissions.reduce((sum, s) => {
          const pct = s.totalMarks > 0 ? (Number(s.score || 0) / s.totalMarks) * 100 : 0;
          return sum + pct;
        }, 0) / totalTeacherTests
      : 0;
    const accuracy = totalTests > 0
      ? Math.round((selfAvg * totalSelfTests + teacherAvg * totalTeacherTests) / totalTests)
      : 0;

    // Find weakest subject from self-practice tests
    const subjectMap: Record<string, { sum: number; count: number; name: string }> = {};
    for (const t of recentTests) {
      if (t.subjectId && t.subject) {
        if (!subjectMap[t.subjectId]) subjectMap[t.subjectId] = { sum: 0, count: 0, name: t.subject.name };
        subjectMap[t.subjectId].sum += Number(t.score || 0);
        subjectMap[t.subjectId].count++;
      }
    }
    let weakestSubject = 'N/A';
    let lowestAvg = Infinity;
    for (const s of Object.values(subjectMap)) {
      const avg = s.sum / s.count;
      if (avg < lowestAvg) { lowestAvg = avg; weakestSubject = s.name; }
    }

    // Merge and sort recent activity (self-tests + teacher submissions)
    const selfActivity = recentTests.slice(0, 5).map(t => ({
      id: t.id,
      type: 'test' as const,
      title: `${t.testType} Test${t.subject ? ` - ${t.subject.name}` : ''}`,
      timestamp: t.completedAt?.toISOString() || t.startedAt.toISOString(),
      score: Math.round(Number(t.score || 0)),
    }));

    const teacherActivity = teacherSubmissions.slice(0, 5).map(s => ({
      id: s.id,
      type: 'test' as const,
      title: `Class Test - ${s.test.title}`,
      timestamp: s.submittedAt.toISOString(),
      score: s.totalMarks > 0 ? Math.round((Number(s.score || 0) / s.totalMarks) * 100) : 0,
    }));

    const recentActivity = [...selfActivity, ...teacherActivity]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);

    const recentTestsList = [
      ...recentTests.slice(0, 5).map(t => ({
        id: t.id,
        testType: t.testType as string,
        subject: t.subject?.name || null,
        score: Math.round(Number(t.score || 0)),
        completedAt: t.completedAt?.toISOString() || null,
      })),
      ...teacherSubmissions.slice(0, 5).map(s => ({
        id: s.id,
        testType: 'CLASS_TEST',
        subject: s.test.subject || null,
        score: s.totalMarks > 0 ? Math.round((Number(s.score || 0) / s.totalMarks) * 100) : 0,
        completedAt: s.submittedAt.toISOString(),
      })),
    ]
      .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime())
      .slice(0, 5);

    return {
      currentStreak: user?.currentStreak || 0,
      longestStreak: user?.longestStreak || 0,
      totalTests,
      accuracy,
      completedLessons: lessonProgress,
      enrolledClasses,
      weakestSubject,
      recentActivity,
      recentTests: recentTestsList,
    };
  }
}

export const studentService = new StudentService();
