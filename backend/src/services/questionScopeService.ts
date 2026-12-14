import { Prisma, TestScopeType } from '@prisma/client';
import { prisma } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

export type CurriculumTestScope =
  | { type: 'DOMAIN'; subjectId: string }
  | { type: 'UNIT'; unitId: string }
  | { type: 'TOPIC'; topicId: string }
  | { type: 'TOPICS'; topicIds: string[] }
  | { type: 'LEGACY_CHAPTER'; chapterId: string; subjectId?: string }
  | { type: 'ALL' };

export interface QuestionScopeInput {
  testType: 'PRACTICE' | 'CHAPTER' | 'FULL';
  subjectId?: string;
  chapterId?: string;
  scope?: CurriculumTestScope;
}

export interface ResolvedQuestionScope {
  where: Prisma.QuestionWhereInput;
  scopeType: TestScopeType;
  subjectId: string | null;
  chapterId: string | null;
  scopeUnitId: string | null;
  scopeNameSnapshot: string | null;
  topicIds: string[];
}

export class QuestionScopeService {
  async resolve(input: QuestionScopeInput): Promise<ResolvedQuestionScope> {
    if (input.scope) {
      const resolved = await this.resolveExplicit(input.scope);
      if (input.testType === 'CHAPTER' && input.scope.type !== 'LEGACY_CHAPTER') {
        throw new ValidationError('Chapter tests must use a legacy Chapter scope.');
      }
      if (input.chapterId && resolved.chapterId !== input.chapterId) {
        throw new ValidationError('The selected chapter conflicts with the requested curriculum scope.');
      }
      if (input.subjectId) {
        if (resolved.subjectId && resolved.subjectId !== input.subjectId) {
          throw new ValidationError('The selected domain conflicts with the requested curriculum scope.');
        }
        if (resolved.scopeUnitId) {
          const unit = await prisma.curriculumUnit.findUnique({ where: { id: resolved.scopeUnitId }, select: { subjectId: true } });
          if (unit?.subjectId !== input.subjectId) throw new ValidationError('The selected unit does not belong to the selected domain.');
        }
        if (resolved.topicIds.length) {
          const topics = await prisma.topic.findMany({ where: { id: { in: resolved.topicIds } }, select: { unit: { select: { subjectId: true } } } });
          if (topics.some((topic) => topic.unit.subjectId !== input.subjectId)) throw new ValidationError('One or more selected topics do not belong to the selected domain.');
        }
        if (resolved.scopeType === 'ALL') throw new ValidationError('Choose either a domain scope or the full question bank, not both.');
      }
      return resolved;
    }

    if (input.chapterId) {
      return this.resolveExplicit({
        type: 'LEGACY_CHAPTER',
        chapterId: input.chapterId,
        subjectId: input.subjectId,
      });
    }

    if (input.testType === 'CHAPTER') {
      throw new ValidationError('Choose a chapter before starting a chapter test.');
    }

    if (input.subjectId) {
      const subject = await prisma.subject.findUnique({
        where: { id: input.subjectId },
        select: { id: true, name: true, displayName: true, curriculumKey: true },
      });
      if (!subject) throw new NotFoundError('Domain');
      return {
        where: { subjectId: subject.id },
        scopeType: 'DOMAIN',
        subjectId: subject.id,
        chapterId: null,
        scopeUnitId: null,
        scopeNameSnapshot: subject.displayName || subject.name,
        topicIds: [],
      };
    }

    return {
      where: {},
      scopeType: 'ALL',
      subjectId: null,
      chapterId: null,
      scopeUnitId: null,
      scopeNameSnapshot: null,
      topicIds: [],
    };
  }

  private async resolveExplicit(scope: CurriculumTestScope): Promise<ResolvedQuestionScope> {
    switch (scope.type) {
      case 'DOMAIN': {
        const domain = await prisma.subject.findUnique({
          where: { id: scope.subjectId },
          select: { id: true, name: true, displayName: true, curriculumKey: true },
        });
        if (!domain || !domain.curriculumKey) throw new NotFoundError('Domain');
        return {
          where: { subjectId: domain.id }, scopeType: 'DOMAIN', subjectId: domain.id,
          chapterId: null, scopeUnitId: null, scopeNameSnapshot: domain.displayName || domain.name, topicIds: [],
        };
      }
      case 'UNIT': {
        const unit = await prisma.curriculumUnit.findFirst({
          where: { id: scope.unitId, isActive: true, subject: { curriculumKey: { not: null } } },
          include: { topics: { where: { isActive: true }, orderBy: { orderIndex: 'asc' }, select: { id: true } } },
        });
        if (!unit) throw new NotFoundError('Unit');
        return {
          where: { topicId: { in: unit.topics.map(({ id }) => id) } }, scopeType: 'UNIT', subjectId: null,
          chapterId: null, scopeUnitId: unit.id, scopeNameSnapshot: unit.name, topicIds: unit.topics.map(({ id }) => id),
        };
      }
      case 'TOPIC': {
        const topic = await prisma.topic.findFirst({
          where: { id: scope.topicId, isActive: true, unit: { isActive: true, subject: { curriculumKey: { not: null } } } },
          select: { id: true, name: true },
        });
        if (!topic) throw new NotFoundError('Topic');
        return {
          where: { topicId: topic.id }, scopeType: 'TOPIC', subjectId: null, chapterId: null,
          scopeUnitId: null, scopeNameSnapshot: topic.name, topicIds: [topic.id],
        };
      }
      case 'TOPICS': {
        const topicIds = [...new Set(scope.topicIds.filter(Boolean))];
        if (!topicIds.length) throw new ValidationError('Select at least one topic.');
        const topics = await prisma.topic.findMany({
          where: { id: { in: topicIds }, isActive: true, unit: { isActive: true, subject: { curriculumKey: { not: null } } } },
          select: { id: true, name: true },
        });
        if (topics.length !== topicIds.length) throw new ValidationError('One or more selected topics are unavailable. Refresh the curriculum and try again.');
        topics.sort((a, b) => a.id.localeCompare(b.id));
        return {
          where: { topicId: { in: topics.map(({ id }) => id) } }, scopeType: 'TOPICS', subjectId: null,
          chapterId: null, scopeUnitId: null, scopeNameSnapshot: topics.map(({ name }) => name).join(', '), topicIds: topics.map(({ id }) => id),
        };
      }
      case 'LEGACY_CHAPTER': {
        const chapter = await prisma.chapter.findUnique({
          where: { id: scope.chapterId }, select: { id: true, name: true, subjectId: true },
        });
        if (!chapter) throw new NotFoundError('Chapter');
        if (scope.subjectId && scope.subjectId !== chapter.subjectId) throw new ValidationError('The selected chapter does not belong to the selected domain.');
        return {
          where: { chapterId: chapter.id }, scopeType: 'LEGACY_CHAPTER', subjectId: chapter.subjectId,
          chapterId: chapter.id, scopeUnitId: null, scopeNameSnapshot: chapter.name, topicIds: [],
        };
      }
      case 'ALL':
        return {
          where: {}, scopeType: 'ALL', subjectId: null, chapterId: null, scopeUnitId: null,
          scopeNameSnapshot: null, topicIds: [],
        };
    }
  }

  async assertHasQuestions(where: Prisma.QuestionWhereInput) {
    const count = await prisma.question.count({ where });
    if (count === 0) throw new ValidationError('No questions are available for this selection yet. Choose another scope.');
    return count;
  }
}

export const questionScopeService = new QuestionScopeService();
