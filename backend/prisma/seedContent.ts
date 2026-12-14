import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

type ChapterSeed = {
  id: string;
  subjectId: string;
  name: string;
  description: string;
  orderIndex: number;
};

type LessonSeed = {
  id: string;
  chapterId: string;
  name: string;
  orderIndex: number;
  content: string;
};

type QuestionSeed = {
  id: string;
  subjectId: string;
  chapterId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  explanation: string;
};

type SubjectSeed = {
  id: string;
  name: string;
  description: string;
  icon: string;
  orderIndex: number;
};

type BadgeSeed = {
  id: string;
  name: string;
  description: string;
  icon: string;
  criteriaType: 'FIRST_TEST' | 'FIRST_LESSON' | 'PERFECT_SCORE' | 'STREAK_3' | 'STREAK_7' | 'STREAK_14' | 'STREAK_30' | 'STREAK_100' | 'TESTS_5' | 'TESTS_10' | 'TESTS_25' | 'TESTS_50' | 'HIGH_SCORER' | 'SUBJECT_MASTERY' | 'FAST_LEARNER' | 'LESSONS_25' | 'DOMAIN_EXPLORER' | 'DIFFICULTY_CLIMBER' | 'IMPROVEMENT_20';
};

type CurriculumContent = {
  subjects: SubjectSeed[];
  chapters: ChapterSeed[];
  lessons: LessonSeed[];
  questions: QuestionSeed[];
  badges: BadgeSeed[];
};

const prisma = new PrismaClient();

async function main() {
  const contentUrl = new URL('./curriculumContent.json', import.meta.url);
  const content = JSON.parse(await readFile(fileURLToPath(contentUrl), 'utf8')) as CurriculumContent;
  const enrichmentUrl = new URL('./lessonEnrichment.json', import.meta.url);
  const enrichments = JSON.parse(await readFile(fileURLToPath(enrichmentUrl), 'utf8')) as Record<string, string>;

  const lessonIds = new Set(content.lessons.map((lesson) => lesson.id));
  const orphanedEnrichments = Object.keys(enrichments).filter((lessonId) => !lessonIds.has(lessonId));
  if (orphanedEnrichments.length) {
    throw new Error(`Lesson enrichment references unknown lessons: ${orphanedEnrichments.join(', ')}`);
  }

  for (const subject of content.subjects) {
    const { id, ...data } = subject;
    await prisma.subject.upsert({ where: { id }, update: data, create: subject });
  }

  for (const chapter of content.chapters) {
    const { id, ...data } = chapter;
    await prisma.chapter.upsert({ where: { id }, update: data, create: chapter });
  }

  for (const lesson of content.lessons) {
    const { id, ...data } = lesson;
    const enrichedLesson = {
      ...lesson,
      content: [lesson.content.trim(), enrichments[id]?.trim()].filter(Boolean).join('\n\n'),
    };
    await prisma.lesson.upsert({ where: { id }, update: { ...data, content: enrichedLesson.content }, create: enrichedLesson });
  }

  for (const question of content.questions) {
    const { id, ...data } = question;
    await prisma.question.upsert({ where: { id }, update: data, create: question });
  }

  for (const badge of content.badges) {
    const { id, ...data } = badge;
    await prisma.badge.upsert({ where: { id }, update: data, create: badge });
  }

  console.log(`Seeded ${content.subjects.length} subjects, ${content.chapters.length} chapters, ${content.lessons.length} lessons (${Object.keys(enrichments).length} enriched), ${content.questions.length} questions, and ${content.badges.length} badges.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
