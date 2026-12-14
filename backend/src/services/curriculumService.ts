import { prisma } from '../config/database.js';
import { NotFoundError } from '../utils/errors.js';

export class CurriculumService {
  async getCurriculum(userId: string) {
    const domains = await prisma.subject.findMany({
      where: { curriculumKey: { not: null } },
      orderBy: { orderIndex: 'asc' },
      include: {
        _count: { select: { questions: true } },
        chapters: {
          orderBy: { orderIndex: 'asc' },
          include: { _count: { select: { lessons: true, questions: true } } },
        },
        questions: { where: { topicId: null }, select: { id: true } },
        units: {
          where: { isActive: true },
          orderBy: { orderIndex: 'asc' },
          include: {
            topics: {
              where: { isActive: true },
              orderBy: { orderIndex: 'asc' },
              include: {
                aliases: { orderBy: { alias: 'asc' }, select: { alias: true } },
                lessons: {
                  select: {
                    id: true,
                    lessonProgress: { where: { userId, completed: true }, select: { id: true } },
                  },
                },
                questions: { select: { id: true } },
                linksFrom: {
                  where: { linkType: 'CROSS_REFERENCE' },
                  include: {
                    toTopic: {
                      include: { unit: { include: { subject: { select: { curriculumKey: true, name: true, displayName: true } } } } },
                    },
                  },
                },
                chapterMaps: { include: { chapter: { select: { id: true, name: true, subjectId: true } } } },
              },
            },
          },
        },
      },
    });

    return domains.map((domain) => {
      const units = domain.units.map((unit) => ({
        id: unit.id,
        key: unit.key,
        name: unit.name,
        description: unit.description,
        orderIndex: unit.orderIndex,
        topics: unit.topics.map((topic) => {
          const completedLessons = topic.lessons.filter((lesson) => lesson.lessonProgress.length > 0).length;
          const totalLessons = topic.lessons.length;
          return {
            id: topic.id,
            key: topic.key,
            name: topic.name,
            description: topic.description,
            priority: topic.priority,
            orderIndex: topic.orderIndex,
            isOptional: topic.isOptional,
            aliases: topic.aliases.map(({ alias }) => alias),
            lessonCount: totalLessons,
            completedLessons,
            progress: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
            questionCount: topic.questions.length,
            legacyChapters: topic.chapterMaps.map(({ chapter }) => chapter),
            links: topic.linksFrom.map(({ linkType, toTopic }) => ({
              type: linkType,
              topicId: toTopic.id,
              topicName: toTopic.name,
              unitName: toTopic.unit.name,
              domainKey: toTopic.unit.subject.curriculumKey,
              domainName: toTopic.unit.subject.displayName || toTopic.unit.subject.name,
            })),
          };
        }),
      }));
      const topics = units.flatMap((unit) => unit.topics);
      const totalLessons = topics.reduce((sum, topic) => sum + topic.lessonCount, 0);
      const completedLessons = topics.reduce((sum, topic) => sum + topic.completedLessons, 0);
      return {
        id: domain.id,
        key: domain.curriculumKey,
        name: domain.displayName || domain.name,
        subjectName: domain.name,
        description: domain.description,
        icon: domain.icon,
        orderIndex: domain.orderIndex,
        unclassifiedQuestionCount: domain.questions.length,
        questionCount: domain._count.questions,
        units,
        topicCount: topics.length,
        lessonCount: totalLessons,
        completedLessons,
        progress: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
        legacyChapters: domain.chapters.map((chapter) => ({
          id: chapter.id,
          name: chapter.name,
          description: chapter.description,
          orderIndex: chapter.orderIndex,
          lessonCount: chapter._count.lessons,
          questionCount: chapter._count.questions,
        })),
      };
    });
  }

  async getTopicLessons(topicId: string, userId: string) {
    const topic = await prisma.topic.findFirst({
      where: { id: topicId, isActive: true, unit: { isActive: true, subject: { curriculumKey: { not: null } } } },
      include: { unit: { include: { subject: true } } },
    });
    if (!topic) throw new NotFoundError('Topic');

    const lessons = await prisma.lesson.findMany({
      where: { topicId: topic.id },
      orderBy: [{ topicOrderIndex: 'asc' }, { id: 'asc' }],
      include: {
        lessonProgress: { where: { userId }, select: { completed: true } },
        chapter: { select: { id: true, name: true, description: true, subjectId: true } },
      },
    });
    return {
      topic: {
        id: topic.id,
        key: topic.key,
        name: topic.name,
        unitId: topic.unitId,
        unitName: topic.unit.name,
        domainId: topic.unit.subjectId,
        domainKey: topic.unit.subject.curriculumKey,
        domainName: topic.unit.subject.displayName || topic.unit.subject.name,
      },
      lessons: lessons.map((lesson) => ({
        id: lesson.id,
        chapterId: lesson.chapterId,
        topicId: lesson.topicId,
        name: lesson.name,
        content: lesson.content,
        orderIndex: lesson.orderIndex,
        topicOrderIndex: lesson.topicOrderIndex,
        order: lesson.topicOrderIndex,
        duration: 10,
        completed: lesson.lessonProgress.some((progress) => progress.completed),
        chapter: lesson.chapter,
      })),
    };
  }
}

export const curriculumService = new CurriculumService();
