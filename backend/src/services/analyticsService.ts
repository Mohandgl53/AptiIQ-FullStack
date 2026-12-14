import { prisma } from '../config/database.js';
import { Prisma } from '@prisma/client';

async function hasCurriculumSchema(): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ available: boolean }>>`
    SELECT (
      to_regclass('public.curriculum_units') IS NOT NULL
      AND to_regclass('public.topics') IS NOT NULL
      AND to_regclass('public.test_scope_topics') IS NOT NULL
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tests' AND column_name = 'scope_type')
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'test_answers' AND column_name = 'topic_id')
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'test_answers' AND column_name = 'topic_name_snapshot')
    ) AS available
  `.catch(() => []);
  return rows[0]?.available === true;
}

export class AnalyticsService {
  async getStudentAnalytics(userId: string) {
    const hasCurriculum = await hasCurriculumSchema();
    const answerSelect = {
      isCorrect: true,
      question: { select: { difficulty: true } },
      ...(hasCurriculum ? {
        topicNameSnapshot: true,
        topic: { select: { name: true } },
      } : {}),
    } satisfies Prisma.TestAnswerSelect;
    const selfTestSelect = {
      id: true,
      testType: true,
      score: true,
      durationSeconds: true,
      completedAt: true,
      subjectId: true,
      chapterId: true,
      totalQuestions: true,
      correctAnswers: true,
      incorrectAnswers: true,
      subject: { select: { name: true } },
      chapter: { select: { name: true } },
      testAnswers: { select: answerSelect },
      ...(hasCurriculum ? {
        scopeType: true,
        scopeNameSnapshot: true,
        scopeUnit: { select: { name: true } },
        scopeTopics: { select: { topic: { select: { name: true } } } },
      } : {}),
    } satisfies Prisma.TestSelect;

    // Fetch both self-practice tests AND teacher test submissions
    const [selfTests, teacherSubmissions] = await Promise.all([
      prisma.test.findMany({
        where: { userId, status: 'COMPLETED' },
        orderBy: { completedAt: 'desc' },
        select: selfTestSelect,
      }),
      prisma.testSubmission.findMany({
        where: { studentId: userId },
        orderBy: { submittedAt: 'desc' },
        include: {
          test: {
            select: {
              title: true,
              subject: true,
              duration: true,
              totalMarks: true,
              questions: {
                select: { id: true, correctAnswer: true },
              },
            },
          },
        },
      }),
    ]);

    const totalSelf = selfTests.length;
    const totalTeacher = teacherSubmissions.length;
    const totalTests = totalSelf + totalTeacher;

    if (totalTests === 0) {
      return {
        totalTests: 0,
        averageScore: 0,
        highestScore: 0,
        lowestScore: 0,
        totalTimeSpentMinutes: 0,
        subjectPerformance: [],
        performanceOverTime: [],
        difficultyBreakdown: { EASY: 0, MEDIUM: 0, HARD: 0 },
        recentTests: [],
      };
    }

    // Self-test scores (already 0-100%)
    const selfScores = selfTests.map((t) => Number(t.score || 0));

    // Teacher test scores normalized to percentage
    const teacherScores = teacherSubmissions.map((s) =>
      s.test.totalMarks > 0 ? Math.round((Number(s.score || 0) / s.test.totalMarks) * 100) : 0
    );

    const allScores = [...selfScores, ...teacherScores];
    const averageScore = Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length);
    const highestScore = Math.round(Math.max(...allScores));
    const lowestScore = Math.round(Math.min(...allScores));

    const totalTimeSpentMinutes = Math.round(
      selfTests.reduce((sum, t) => sum + (t.durationSeconds || 0), 0) / 60 +
      teacherSubmissions.reduce((sum, s) => sum + (s.test.duration || 0), 0)
    );

    // Subject performance — self tests
    const subjectMap: Record<string, { name: string; scores: number[]; tests: number }> = {};
    for (const t of selfTests) {
      if (t.subjectId && t.subject) {
        if (!subjectMap[t.subjectId]) subjectMap[t.subjectId] = { name: t.subject.name, scores: [], tests: 0 };
        subjectMap[t.subjectId].scores.push(Number(t.score || 0));
        subjectMap[t.subjectId].tests++;
      }
    }
    // Teacher tests — use subject string as key
    for (const s of teacherSubmissions) {
      if (s.test.subject) {
        const key = `teacher-${s.test.subject}`;
        if (!subjectMap[key]) subjectMap[key] = { name: s.test.subject, scores: [], tests: 0 };
        const pct = s.test.totalMarks > 0 ? Math.round((Number(s.score || 0) / s.test.totalMarks) * 100) : 0;
        subjectMap[key].scores.push(pct);
        subjectMap[key].tests++;
      }
    }

    const subjectPerformance = Object.values(subjectMap).map((s) => ({
      subject: s.name,
      tests: s.tests,
      avgScore: Math.round(s.scores.reduce((a, b) => a + b, 0) / s.scores.length),
      bestScore: Math.round(Math.max(...s.scores)),
    }));

    // Performance over time — merge both sources, last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const selfOverTime = selfTests
      .filter((t) => t.completedAt && t.completedAt >= thirtyDaysAgo)
      .map((t) => ({
        date: t.completedAt!.toISOString().split('T')[0],
        score: Math.round(Number(t.score || 0)),
        testType: t.testType as string,
        subject: t.subject?.name || null,
      }));

    const teacherOverTime = teacherSubmissions
      .filter((s) => s.submittedAt >= thirtyDaysAgo)
      .map((s) => ({
        date: s.submittedAt.toISOString().split('T')[0],
        score: s.test.totalMarks > 0 ? Math.round((Number(s.score || 0) / s.test.totalMarks) * 100) : 0,
        testType: 'CLASS_TEST',
        subject: s.test.subject || null,
      }));

    const performanceOverTime = [...selfOverTime, ...teacherOverTime]
      .sort((a, b) => a.date.localeCompare(b.date));

    // Difficulty breakdown — only from self-practice tests (teacher tests don't have difficulty)
    const difficultyMap: Record<string, { correct: number; total: number }> = {
      EASY: { correct: 0, total: 0 },
      MEDIUM: { correct: 0, total: 0 },
      HARD: { correct: 0, total: 0 },
    };
    for (const t of selfTests) {
      for (const ans of t.testAnswers) {
        const diff = ans.question.difficulty;
        if (difficultyMap[diff]) {
          difficultyMap[diff].total++;
          if (ans.isCorrect) difficultyMap[diff].correct++;
        }
      }
    }
    const difficultyBreakdown = Object.fromEntries(
      Object.entries(difficultyMap).map(([k, v]) => [
        k,
        v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
      ])
    );

    // Recent tests — merge both, last 10
    const selfRecent = selfTests.slice(0, 10).map((t) => ({
      id: t.id,
      testType: t.testType as string,
      isTeacherTest: false,
      subject: t.subject?.name || null,
      chapter: t.chapter?.name || null,
      scopeType: 'scopeType' in t ? t.scopeType : null,
      scopeName: ('scopeNameSnapshot' in t ? t.scopeNameSnapshot : null) || ('scopeUnit' in t ? t.scopeUnit?.name : null) || null,
      topicNames: [...new Set(t.testAnswers.map((answer) => ('topicNameSnapshot' in answer ? answer.topicNameSnapshot : null) || ('topic' in answer ? answer.topic?.name : null)).filter((name): name is string => Boolean(name)))],
      score: Math.round(Number(t.score || 0)),
      totalQuestions: t.totalQuestions,
      correctAnswers: t.correctAnswers || 0,
      incorrectAnswers: t.incorrectAnswers || 0,
      durationSeconds: t.durationSeconds,
      completedAt: t.completedAt?.toISOString() || null,
    }));

    const teacherRecent = teacherSubmissions.slice(0, 10).map((s) => {
      const pct = s.test.totalMarks > 0 ? Math.round((Number(s.score || 0) / s.test.totalMarks) * 100) : 0;
      const answersObj = s.answers as Record<string, { isCorrect: boolean }>;
      const correct = Object.values(answersObj).filter((a) => a.isCorrect).length;
      const total = s.test.questions.length;
      return {
        id: s.id,
        testType: 'CLASS_TEST',
        isTeacherTest: true,
        subject: s.test.subject || s.test.title,
        chapter: null,
        score: pct,
        totalQuestions: total,
        correctAnswers: correct,
        incorrectAnswers: total - correct,
        durationSeconds: null,
        completedAt: s.submittedAt.toISOString(),
      };
    });

    const recentTests = [...selfRecent, ...teacherRecent]
      .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime())
      .slice(0, 10);

    return {
      totalTests,
      averageScore,
      highestScore,
      lowestScore,
      totalTimeSpentMinutes,
      subjectPerformance,
      performanceOverTime,
      difficultyBreakdown,
      recentTests,
    };
  }
}

export const analyticsService = new AnalyticsService();
