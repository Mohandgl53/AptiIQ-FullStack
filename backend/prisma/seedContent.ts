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
  criteriaType: 'FIRST_TEST' | 'PERFECT_SCORE' | 'STREAK_7' | 'STREAK_30' | 'TESTS_10' | 'TESTS_50' | 'HIGH_SCORER' | 'SUBJECT_MASTERY' | 'FAST_LEARNER';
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
    await prisma.lesson.upsert({ where: { id }, update: data, create: lesson });
  }

  for (const question of content.questions) {
    const { id, ...data } = question;
    await prisma.question.upsert({ where: { id }, update: data, create: question });
  }

  for (const badge of content.badges) {
    const { id, ...data } = badge;
    await prisma.badge.upsert({ where: { id }, update: data, create: badge });
  }

  console.log(`Seeded ${content.subjects.length} subjects, ${content.chapters.length} chapters, ${content.lessons.length} lessons, ${content.questions.length} questions, and ${content.badges.length} badges.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
