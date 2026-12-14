import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { prisma } from '../config/database.js';
import { successResponse } from '../utils/response.js';
import { badgeService } from '../services/badgeService.js';
import { notificationService } from '../services/notificationService.js';
import { curriculumService } from '../services/curriculumService.js';

export class LearningController {
  async getCurriculum(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const curriculum = await curriculumService.getCurriculum(req.user!.userId);
      res.json(successResponse(curriculum));
    } catch (error) {
      next(error);
    }
  }

  async getTopicLessons(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await curriculumService.getTopicLessons(String(req.params.topicId), req.user!.userId);
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getSubjects(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;

      const subjects = await prisma.subject.findMany({
        orderBy: { orderIndex: 'asc' },
        include: {
          _count: { select: { chapters: true, questions: true } },
          chapters: {
            include: {
              lessons: {
                include: {
                  lessonProgress: { where: { userId } },
                },
              },
            },
          },
        },
      });

      // Compute progress per subject
      const result = subjects.map(s => {
        const totalLessons = s.chapters.reduce((sum, ch) => sum + ch.lessons.length, 0);
        const completedLessons = s.chapters.reduce(
          (sum, ch) => sum + ch.lessons.filter(l => l.lessonProgress.some(p => p.completed)).length,
          0
        );
        const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
        return {
          id: s.id,
          name: s.name,
          description: s.description,
          icon: s.icon,
          orderIndex: s.orderIndex,
          chaptersCount: s._count.chapters,
          totalLessons,
          completedLessons,
          progress,
        };
      });

      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getChapters(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { subjectId } = req.params;
      const userId = req.user!.userId;

      const chapters = await prisma.chapter.findMany({
        where: { subjectId: String(subjectId) },
        orderBy: { orderIndex: 'asc' },
        include: {
          _count: { select: { lessons: true, questions: true } },
          subject: { select: { id: true, name: true } },
          lessons: {
            include: {
              lessonProgress: { where: { userId } },
            },
          },
        },
      });

      const result = chapters.map(ch => {
        const totalLessons = ch.lessons.length;
        const completedLessons = ch.lessons.filter(l => l.lessonProgress.some(p => p.completed)).length;
        const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
        return {
          id: ch.id,
          subjectId: ch.subjectId,
          subject: ch.subject,
          name: ch.name,
          description: ch.description,
          orderIndex: ch.orderIndex,
          order: ch.orderIndex,
          lessonsCount: ch._count.lessons,
          progress,
        };
      });

      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getLessons(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { chapterId } = req.params;
      const userId = req.user!.userId;
      
      const lessons = await prisma.lesson.findMany({
        where: { chapterId: String(chapterId) },
        orderBy: { orderIndex: 'asc' },
        include: {
          lessonProgress: { where: { userId } },
          chapter: { select: { name: true, description: true, subjectId: true, subject: { select: { name: true } } } },
        },
      });

      const result = lessons.map(l => ({
        id: l.id,
        chapterId: l.chapterId,
        name: l.name,
        content: l.content,
        orderIndex: l.orderIndex,
        order: l.orderIndex,
        duration: 10, // default read time in minutes
        completed: l.lessonProgress.some(p => p.completed),
        chapter: l.chapter,
      }));
      
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getLesson(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { lessonId } = req.params;
      const userId = req.user!.userId;
      
      const lesson = await prisma.lesson.findUnique({
        where: { id: String(lessonId) },
        include: {
          chapter: {
            include: { subject: true },
          },
          lessonProgress: { where: { userId } },
        },
      });

      if (!lesson) {
        return res.status(404).json({ error: 'Lesson not found' });
      }

      const result = {
        id: lesson.id,
        chapterId: lesson.chapterId,
        topicId: lesson.topicId,
        topicOrderIndex: lesson.topicOrderIndex,
        name: lesson.name,
        content: lesson.content,
        orderIndex: lesson.orderIndex,
        order: lesson.orderIndex,
        duration: 10,
        completed: lesson.lessonProgress.some(p => p.completed),
        chapter: lesson.chapter,
      };
      
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async markLessonComplete(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { lessonId } = req.params;
      const userId = req.user!.userId;
      const existingProgress = await prisma.lessonProgress.findUnique({
        where: { userId_lessonId: { userId, lessonId: String(lessonId) } },
        select: { completed: true, completedAt: true },
      });
      
      const progress = await prisma.lessonProgress.upsert({
        where: {
          userId_lessonId: {
            userId,
            lessonId: String(lessonId),
          },
        },
        create: {
          userId,
          lessonId: String(lessonId),
          completed: true,
          completedAt: new Date(),
        },
        update: {
          completed: true,
          ...(existingProgress?.completedAt ? {} : { completedAt: new Date() }),
        },
      });
      
      res.json(successResponse(progress, 'Lesson marked as complete'));

      // Award badges and update streak after lesson completion (fire-and-forget)
      const lesson = await prisma.lesson.findUnique({
        where: { id: String(lessonId) },
        select: { chapter: { select: { subjectId: true } } },
      });
      badgeService.onActivity(userId, { subjectId: lesson?.chapter?.subjectId })
        .then(({ newBadges }) => Promise.all(newBadges.map((name) => notificationService.push(userId, {
          title: 'Badge earned', message: `You earned the "${name}" badge.`, type: 'ACHIEVEMENT', category: 'achievements', icon: '🏅',
        }))))
        .catch(() => {});
    } catch (error) {
      next(error);
    }
  }

  async getUserProgress(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      
      const progress = await prisma.lessonProgress.findMany({
        where: { userId, completed: true },
        include: {
          lesson: {
            include: {
              chapter: {
                include: {
                  subject: true,
                },
              },
            },
          },
        },
      });
      
      res.json(successResponse(progress));
    } catch (error) {
      next(error);
    }
  }

  async createLesson(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const chapterId = String(req.params.chapterId);
      const { name, content, orderIndex } = req.body;

      if (!name || !content) {
        return res.status(400).json({ error: 'name and content are required' });
      }

      const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
      if (!chapter) {
        return res.status(404).json({ error: 'Chapter not found' });
      }

      const nextOrder = orderIndex ?? (await prisma.lesson.count({ where: { chapterId } })) + 1;

      const lesson = await prisma.lesson.create({
        data: {
          chapterId,
          name,
          content,
          orderIndex: nextOrder,
        },
      });

      res.status(201).json(successResponse(lesson, 'Lesson created successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const learningController = new LearningController();
