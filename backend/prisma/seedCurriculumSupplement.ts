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

type CurriculumSupplement = {
  chapters: ChapterSeed[];
  lessons: LessonSeed[];
  questions: QuestionSeed[];
};

const prisma = new PrismaClient();

async function main() {
  const contentUrl = new URL('./curriculumSupplement.json', import.meta.url);
  const content = JSON.parse(await readFile(fileURLToPath(contentUrl), 'utf8')) as CurriculumSupplement;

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

  console.log(`Seeded ${content.chapters.length} chapters, ${content.lessons.length} lessons, and ${content.questions.length} questions.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
