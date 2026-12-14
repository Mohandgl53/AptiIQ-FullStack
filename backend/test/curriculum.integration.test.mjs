import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { prisma } from '../dist/config/database.js';
import { curriculumService } from '../dist/services/curriculumService.js';
import { questionScopeService } from '../dist/services/questionScopeService.js';
import { testService } from '../dist/services/testService.js';
import { adminService } from '../dist/services/adminService.js';

let fixture;
const createdQuestionIds = [];
const createdLessonIds = [];
const createdTestIds = [];

before(async () => {
  const domains = await prisma.subject.findMany({ where: { curriculumKey: { not: null } }, include: { units: { orderBy: { orderIndex: 'asc' }, include: { topics: { where: { isActive: true }, orderBy: { orderIndex: 'asc' } } } } }, orderBy: { orderIndex: 'asc' } });
  assert.equal(domains.length, 3, 'seeded curriculum should have 3 domains');
  const subject = domains[0];
  const topics = subject.units.filter((unit) => unit.topics.length > 0).slice(0, 2).map((unit) => unit.topics[0]);
  assert.equal(topics.length, 2, 'fixture domain should contain at least 2 topics');
  const chapter = await prisma.chapter.findFirst({ where: { subjectId: subject.id }, select: { id: true } });
  const user = await prisma.user.findFirst({ select: { id: true } });
  assert.ok(chapter && user, 'clone must have a legacy Chapter and User for test integration');
  fixture = { subject, topics, chapter, user };
  const addQuestion = (topicId) => ({
    id: randomUUID(), subjectId: subject.id, chapterId: chapter.id, topicId,
    questionText: `Curriculum scope integration fixture ${randomUUID()}`,
    optionA: 'A', optionB: 'B', optionC: 'C', optionD: 'D', correctAnswer: 'A', difficulty: 'EASY',
  });
  const questions = [addQuestion(topics[0].id), addQuestion(topics[1].id), addQuestion(null)];
  await prisma.question.createMany({ data: questions });
  createdQuestionIds.push(...questions.map(({ id }) => id));
  const lesson = await prisma.lesson.create({ data: { chapterId: chapter.id, name: `Curriculum lesson classification fixture ${randomUUID()}`, content: 'test fixture only', orderIndex: 900000 } });
  createdLessonIds.push(lesson.id);
});

after(async () => {
  if (createdTestIds.length) await prisma.test.deleteMany({ where: { id: { in: createdTestIds } } });
  if (createdLessonIds.length) await prisma.lesson.deleteMany({ where: { id: { in: createdLessonIds } } });
  if (createdQuestionIds.length) await prisma.question.deleteMany({ where: { id: { in: createdQuestionIds } } });
  const [lessons, questions, tests, answers, teacherTests, submissions, units, topics, aliases, links, chapterMaps, ledger] = await Promise.all([
    prisma.lesson.count(), prisma.question.count(), prisma.test.count(), prisma.testAnswer.count(),
    prisma.teacherTest.count(), prisma.testSubmission.count(), prisma.curriculumUnit.count(), prisma.topic.count(),
    prisma.topicAlias.count(), prisma.topicLink.count(), prisma.chapterTopic.count(),
    prisma.$queryRaw`SELECT migration_name FROM "_prisma_migrations" ORDER BY started_at ASC`,
  ]);
  assert.deepEqual({ lessons, questions, tests, answers, teacherTests, submissions }, { lessons: 31, questions: 20, tests: 4, answers: 46, teacherTests: 2, submissions: 2 }, 'existing lesson, question, practice-test, answer, and teacher-test rows must be preserved');
  assert.deepEqual({ units, topics, aliases, links, chapterMaps }, { units: 24, topics: 146, aliases: 75, links: 4, chapterMaps: 0 });
  const migrationNames = ledger.map(({ migration_name }) => migration_name);
  assert.equal(migrationNames.length, 9);
  assert.equal(migrationNames.at(-1), '20261210173000_topic_aware_curriculum');
  assert.ok(!migrationNames.includes('20261209130000_expand_badge_criteria'));
  assert.ok(!migrationNames.includes('20261209130500_seed_unique_badges'));
  await prisma.$disconnect();
});

test('curriculum API service returns all canonical domains and stable syllabus counts', async () => {
  const domains = await curriculumService.getCurriculum(fixture.user.id);
  assert.equal(domains.length, 3);
  assert.equal(domains.reduce((n, domain) => n + domain.units.length, 0), 24);
  assert.equal(domains.reduce((n, domain) => n + domain.topicCount, 0), 146);
  assert.equal(domains.reduce((n, domain) => n + domain.legacyChapters.length, 0), 10, 'legacy Chapter library should remain independently accessible');
  assert.ok(domains.flatMap((domain) => domain.units).flatMap((unit) => unit.topics).some((topic) => topic.links.length > 0));
});

test('Domain, Unit, Topic, and legacy Chapter filters constrain questions exactly', async () => {
  const domain = await questionScopeService.resolve({ testType: 'PRACTICE', scope: { type: 'DOMAIN', subjectId: fixture.subject.id } });
  assert.equal(domain.where.subjectId, fixture.subject.id);
  assert.equal(await prisma.question.count({ where: domain.where }), await prisma.question.count({ where: { subjectId: fixture.subject.id } }));

  const unit = await questionScopeService.resolve({ testType: 'PRACTICE', scope: { type: 'UNIT', unitId: fixture.subject.units[0].id } });
  assert.deepEqual(unit.where.topicId.in.sort(), fixture.subject.units[0].topics.map(({ id }) => id).sort());
  assert.ok(unit.where.topicId.in.includes(fixture.topics[0].id));
  assert.ok(!unit.where.topicId.in.includes(fixture.topics[1].id), 'Unit scope must exclude topics from another unit');
  assert.equal(await prisma.question.count({ where: unit.where }), 1, 'Unit scope must omit unclassified questions');
  const unitAdminQuestions = await adminService.getQuestions({ unitId: fixture.subject.units[0].id });
  assert.deepEqual(unitAdminQuestions.map(({ id }) => id), [createdQuestionIds[0]], 'Admin Unit filter should use the same topic membership');

  const topic = await questionScopeService.resolve({ testType: 'PRACTICE', scope: { type: 'TOPIC', topicId: fixture.topics[0].id } });
  assert.equal(await prisma.question.count({ where: topic.where }), 1);
  const adminTopicQuestions = await adminService.getQuestions({ topicId: fixture.topics[0].id });
  assert.deepEqual(adminTopicQuestions.map(({ id }) => id), [createdQuestionIds[0]]);
  assert.equal(await prisma.question.count({ where: { ...topic.where, id: { in: [createdQuestionIds[1], createdQuestionIds[2]] } } }), 0);

  const legacy = await questionScopeService.resolve({ testType: 'PRACTICE', scope: { type: 'LEGACY_CHAPTER', chapterId: fixture.chapter.id, subjectId: fixture.subject.id } });
  assert.deepEqual(legacy.where, { chapterId: fixture.chapter.id });
  await assert.rejects(() => questionScopeService.resolve({ testType: 'PRACTICE', scope: { type: 'LEGACY_CHAPTER', chapterId: fixture.chapter.id, subjectId: 'wrong-domain' } }));
  await assert.rejects(() => questionScopeService.resolve({ testType: 'PRACTICE', subjectId: 'wrong-domain', scope: { type: 'TOPIC', topicId: fixture.topics[0].id } }));
  const many = await questionScopeService.resolve({ testType: 'PRACTICE', scope: { type: 'TOPICS', topicIds: fixture.topics.map(({ id }) => id) } });
  assert.equal(await prisma.question.count({ where: many.where }), 2, 'Multi-Topic scope should be the strict union of selected Topics');
  const oldSubjectRequest = await questionScopeService.resolve({ testType: 'PRACTICE', subjectId: fixture.subject.id });
  assert.equal(oldSubjectRequest.scopeType, 'DOMAIN', 'Subject-only legacy Practice should remain full-domain');
  const oldChapterRequest = await questionScopeService.resolve({ testType: 'CHAPTER', subjectId: fixture.subject.id, chapterId: fixture.chapter.id });
  assert.equal(oldChapterRequest.scopeType, 'LEGACY_CHAPTER');
  await assert.rejects(() => questionScopeService.assertHasQuestions({ id: 'known-no-match' }));
});

test('starting a scoped test stores its scope and per-answer topic snapshots', async () => {
  const started = await testService.startTest(fixture.user.id, {
    testType: 'PRACTICE', questionCount: 10,
    scope: { type: 'TOPIC', topicId: fixture.topics[0].id },
  });
  assert.ok(started);
  createdTestIds.push(started.id);
  assert.equal(started.scopeType, 'TOPIC');
  assert.equal(started.scopeNameSnapshot, fixture.topics[0].name);
  assert.equal(started.totalQuestions, 1);
  const answer = await prisma.testAnswer.findFirst({ where: { testId: started.id } });
  assert.equal(answer?.topicId, fixture.topics[0].id);
  assert.equal(answer?.topicNameSnapshot, fixture.topics[0].name);
});

test('admin lesson assignment is explicit, domain-validated, and removable', async () => {
  const lessonId = createdLessonIds[0];
  const assigned = await adminService.setLessonTopic(lessonId, fixture.topics[0].id);
  assert.equal(assigned.topicId, fixture.topics[0].id);
  assert.ok(assigned.topicOrderIndex >= 1);
  await assert.rejects(() => adminService.setLessonTopic(lessonId, 'missing-topic'));
  const cleared = await adminService.setLessonTopic(lessonId, null);
  assert.equal(cleared.topicId, null);
  assert.equal(cleared.topicOrderIndex, null);
});
