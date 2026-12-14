import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/bcrypt.js';
import { seedLessons } from './seedLessons.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to seed demo accounts in production. Provision production users through a secure admin workflow.');
}

const prisma = new PrismaClient();

// Prefer the operator-provided passwords; otherwise generate random ones so no
// shared demo credentials are baked into the repository.
const adminPasswordPlain = process.env.SEED_ADMIN_PASSWORD || randomBytes(12).toString('base64url');
const studentPasswordPlain = process.env.SEED_STUDENT_PASSWORD || randomBytes(12).toString('base64url');
const teacherPasswordPlain = process.env.SEED_TEACHER_PASSWORD || randomBytes(12).toString('base64url');

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await hashPassword(adminPasswordPlain);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@aptiq.com' },
    update: {},
    create: {
      email: 'admin@aptiq.com',
      passwordHash: adminPassword,
      name: 'Admin User',
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin user created');

  // Create test student
  const studentPassword = await hashPassword(studentPasswordPlain);
  const student = await prisma.user.upsert({
    where: { email: 'student@test.com' },
    update: {},
    create: {
      email: 'student@test.com',
      passwordHash: studentPassword,
      name: 'Test Student',
      college: 'Test University',
      role: 'STUDENT',
    },
  });
  console.log('✅ Test student created');

  // Create test teacher
  const teacherPassword = await hashPassword(teacherPasswordPlain);
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@aptiq.com' },
    update: {},
    create: {
      email: 'teacher@aptiq.com',
      passwordHash: teacherPassword,
      name: 'Test Teacher',
      college: 'Test University',
      role: 'TEACHER',
    },
  });
  console.log('✅ Test teacher created');

  // Create subjects
  const subjects = await Promise.all([
    prisma.subject.upsert({
      where: { id: 'math-001' },
      update: {},
      create: {
        id: 'math-001',
        name: 'Mathematics',
        description: 'Quantitative aptitude and mathematical reasoning',
        icon: '🔢',
        orderIndex: 1,
      },
    }),
    prisma.subject.upsert({
      where: { id: 'logic-001' },
      update: {},
      create: {
        id: 'logic-001',
        name: 'Logical Reasoning',
        description: 'Analytical and logical thinking',
        icon: '🧠',
        orderIndex: 2,
      },
    }),
    prisma.subject.upsert({
      where: { id: 'verbal-001' },
      update: {},
      create: {
        id: 'verbal-001',
        name: 'Verbal Ability',
        description: 'English language and comprehension',
        icon: '📚',
        orderIndex: 3,
      },
    }),
  ]);
  console.log('✅ Subjects created');

  // ── MATHEMATICS CHAPTERS ──────────────────────────────────────────────────
  await Promise.all([
    prisma.chapter.upsert({ where: { id: 'math-ch-001' }, update: {}, create: { id: 'math-ch-001', subjectId: 'math-001', name: 'Number Systems', description: 'Types of numbers, LCM, HCF, divisibility rules', orderIndex: 1 } }),
    prisma.chapter.upsert({ where: { id: 'math-ch-002' }, update: {}, create: { id: 'math-ch-002', subjectId: 'math-001', name: 'Percentages & Profit/Loss', description: 'Percentage calculations, profit, loss, discount', orderIndex: 2 } }),
    prisma.chapter.upsert({ where: { id: 'math-ch-003' }, update: {}, create: { id: 'math-ch-003', subjectId: 'math-001', name: 'Time, Speed & Distance', description: 'Speed-distance-time problems, trains, boats', orderIndex: 3 } }),
    prisma.chapter.upsert({ where: { id: 'math-ch-004' }, update: {}, create: { id: 'math-ch-004', subjectId: 'math-001', name: 'Ratio, Proportion & Averages', description: 'Ratios, proportions, mixtures, averages', orderIndex: 4 } }),
  ]);

  // ── LOGICAL REASONING CHAPTERS ────────────────────────────────────────────
  await Promise.all([
    prisma.chapter.upsert({ where: { id: 'logic-ch-001' }, update: {}, create: { id: 'logic-ch-001', subjectId: 'logic-001', name: 'Series & Patterns', description: 'Number series, letter series, pattern recognition', orderIndex: 1 } }),
    prisma.chapter.upsert({ where: { id: 'logic-ch-002' }, update: {}, create: { id: 'logic-ch-002', subjectId: 'logic-001', name: 'Coding & Decoding', description: 'Letter coding, number coding, substitution', orderIndex: 2 } }),
    prisma.chapter.upsert({ where: { id: 'logic-ch-003' }, update: {}, create: { id: 'logic-ch-003', subjectId: 'logic-001', name: 'Syllogisms & Statements', description: 'Logical deductions, conclusions, assumptions', orderIndex: 3 } }),
  ]);

  // ── VERBAL ABILITY CHAPTERS ───────────────────────────────────────────────
  await Promise.all([
    prisma.chapter.upsert({ where: { id: 'verbal-ch-001' }, update: {}, create: { id: 'verbal-ch-001', subjectId: 'verbal-001', name: 'Vocabulary', description: 'Synonyms, antonyms, word meanings', orderIndex: 1 } }),
    prisma.chapter.upsert({ where: { id: 'verbal-ch-002' }, update: {}, create: { id: 'verbal-ch-002', subjectId: 'verbal-001', name: 'Reading Comprehension', description: 'Passage reading, inference, main idea', orderIndex: 2 } }),
    prisma.chapter.upsert({ where: { id: 'verbal-ch-003' }, update: {}, create: { id: 'verbal-ch-003', subjectId: 'verbal-001', name: 'Grammar & Sentence Correction', description: 'Tenses, subject-verb agreement, error spotting', orderIndex: 3 } }),
  ]);

  console.log('✅ Chapters created');

  // Lessons are seeded by seedLessons() below

  // Create or update sample questions without adding another copy on each seed run.
  const sampleQuestions: Prisma.QuestionUncheckedCreateInput[] = [
      {
        id: 'seed-question-math-percent-of-number',
        subjectId: 'math-001',
        chapterId: 'math-ch-001',
        questionText: 'What is 15% of 200?',
        optionA: '25',
        optionB: '30',
        optionC: '35',
        optionD: '40',
        correctAnswer: 'B',
        difficulty: 'EASY',
        explanation: '15% of 200 = (15/100) × 200 = 30',
      },
      {
        id: 'seed-question-math-train-speed',
        subjectId: 'math-001',
        chapterId: 'math-ch-001',
        questionText: 'If a train travels 120 km in 2 hours, what is its speed?',
        optionA: '50 km/h',
        optionB: '60 km/h',
        optionC: '70 km/h',
        optionD: '80 km/h',
        correctAnswer: 'B',
        difficulty: 'EASY',
        explanation: 'Speed = Distance/Time = 120/2 = 60 km/h',
      },
      {
        id: 'seed-question-logic-number-series',
        subjectId: 'logic-001',
        questionText: 'Complete the series: 2, 6, 12, 20, ?',
        optionA: '28',
        optionB: '30',
        optionC: '32',
        optionD: '34',
        correctAnswer: 'B',
        difficulty: 'MEDIUM',
        explanation: 'Pattern: +4, +6, +8, +10. Next is 20 + 10 = 30',
      },
      {
        id: 'seed-question-verbal-synonym-abundant',
        subjectId: 'verbal-001',
        questionText: 'Choose the synonym of "Abundant":',
        optionA: 'Scarce',
        optionB: 'Plentiful',
        optionC: 'Rare',
        optionD: 'Limited',
        correctAnswer: 'B',
        difficulty: 'EASY',
        explanation: 'Abundant means plentiful or in large quantities',
      },
      {
        id: 'seed-question-math-profit-discount',
        subjectId: 'math-001',
        questionText: 'A shopkeeper marks up goods by 40% and gives a discount of 20%. What is the net profit percentage?',
        optionA: '10%',
        optionB: '12%',
        optionC: '15%',
        optionD: '20%',
        correctAnswer: 'B',
        difficulty: 'HARD',
        explanation: 'Let CP = 100. MP = 140. SP = 140 × 0.8 = 112. Profit = 12%',
      },
  ];

  for (const { id, ...questionData } of sampleQuestions) {
    // Adopt an existing seeded or manually-created equivalent instead of creating a duplicate.
    const existing = await prisma.question.findFirst({
      where: {
        subjectId: questionData.subjectId,
        questionText: questionData.questionText,
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.question.update({ where: { id: existing.id }, data: questionData });
    } else {
      await prisma.question.upsert({
        where: { id },
        update: questionData,
        create: { id, ...questionData },
      });
    }
  }
  console.log('✅ Sample questions created');

  // Distinct, one-time achievements backed by independent criteria.
  const badgeSeeds = [
    { id: 'badge-first-test', name: 'First Attempt', description: 'Complete your first test', icon: 'target', criteriaType: 'FIRST_TEST' },
    { id: 'badge-perfect', name: 'Flawless Run', description: 'Score 100% on any test', icon: 'sparkles', criteriaType: 'PERFECT_SCORE' },
    { id: 'badge-streak-7', name: 'Weekly Rhythm', description: 'Study on seven consecutive days', icon: 'calendar', criteriaType: 'STREAK_7' },
    { id: 'badge-streak-30', name: 'Month of Momentum', description: 'Study on thirty consecutive days', icon: 'rocket', criteriaType: 'STREAK_30' },
    { id: 'badge-tests-10', name: 'Practice Builder', description: 'Complete ten practice or class tests', icon: 'chart-bars', criteriaType: 'TESTS_10' },
    { id: 'badge-tests-50', name: 'Test Marathon', description: 'Complete fifty practice or class tests', icon: 'trophy', criteriaType: 'TESTS_50' },
    { id: 'badge-high-scorer', name: '90% Club', description: 'Score 90% or above on any test', icon: 'gauge', criteriaType: 'HIGH_SCORER' },
    { id: 'badge-subject-mastery', name: 'Subject Finisher', description: 'Complete all lessons in a subject', icon: 'graduation', criteriaType: 'SUBJECT_MASTERY' },
    { id: 'badge-fast-learner', name: '10-Lesson Run', description: 'Complete ten learning lessons', icon: 'book-check', criteriaType: 'FAST_LEARNER' },
    { id: 'badge-first-lesson', name: 'First Page', description: 'Complete your first learning lesson', icon: 'book', criteriaType: 'FIRST_LESSON' },
    { id: 'badge-lessons-25', name: 'Learning Cartographer', description: 'Complete twenty-five learning lessons', icon: 'map', criteriaType: 'LESSONS_25' },
    { id: 'badge-domain-explorer', name: 'Three-Domain Explorer', description: 'Complete lessons in quantitative, reasoning, and verbal learning', icon: 'brain-circuit', criteriaType: 'DOMAIN_EXPLORER' },
    { id: 'badge-streak-3', name: 'Three-Day Rhythm', description: 'Study on three consecutive days', icon: 'clock', criteriaType: 'STREAK_3' },
    { id: 'badge-streak-14', name: 'Fortnight Focus', description: 'Study on fourteen consecutive days', icon: 'flame', criteriaType: 'STREAK_14' },
    { id: 'badge-streak-100', name: 'Century of Study', description: 'Study on one hundred consecutive days', icon: 'crown', criteriaType: 'STREAK_100' },
    { id: 'badge-tests-5', name: 'Five-Test Foundation', description: 'Complete five practice or class tests', icon: 'clipboard', criteriaType: 'TESTS_5' },
    { id: 'badge-tests-25', name: 'Test Strategist', description: 'Complete twenty-five practice or class tests', icon: 'chart-combined', criteriaType: 'TESTS_25' },
    { id: 'badge-difficulty-climber', name: 'Hard-Question Climber', description: 'Answer twenty hard questions correctly', icon: 'chart-down', criteriaType: 'DIFFICULTY_CLIMBER' },
    { id: 'badge-improvement-20', name: 'Personal Best Lift', description: 'Improve your test score by twenty percentage points', icon: 'trending-up', criteriaType: 'IMPROVEMENT_20' },
  ] as const;
  await Promise.all(badgeSeeds.map((badge) => prisma.badge.upsert({
    where: { id: badge.id },
    update: { name: badge.name, description: badge.description, icon: badge.icon, criteriaType: badge.criteriaType },
    create: badge,
  })));
  console.log('✅ Badges created');

  // Create sample tournaments
  const now = new Date();
  await Promise.all([
    prisma.tournament.upsert({
      where: { id: 'tournament-001' },
      update: {},
      create: {
        id: 'tournament-001',
        name: 'National Aptitude Championship 2026',
        description: 'The biggest aptitude competition in India. Test your skills against thousands of students nationwide.',
        organizer: 'AptiIQ',
        organizerType: 'COUNTRY',
        level: 'INTERMEDIATE',
        status: 'UPCOMING',
        startDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        endDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
        registrationDeadline: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
        prizePool: '₹50,000',
        maxParticipants: 10000,
        duration: 90,
        questionsCount: 60,
        tags: ['aptitude', 'national', 'cash-prize'],
      },
    }),
    prisma.tournament.upsert({
      where: { id: 'tournament-002' },
      update: {},
      create: {
        id: 'tournament-002',
        name: 'Campus Quant Battle',
        description: 'Quantitative aptitude showdown for college students. Prove your math skills!',
        organizer: 'Test University',
        organizerType: 'COLLEGE',
        level: 'BEGINNER',
        status: 'ONGOING',
        startDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
        endDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
        registrationDeadline: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
        prizePool: '₹5,000',
        maxParticipants: 500,
        duration: 45,
        questionsCount: 30,
        tags: ['quantitative', 'college', 'beginner'],
      },
    }),
    prisma.tournament.upsert({
      where: { id: 'tournament-003' },
      update: {},
      create: {
        id: 'tournament-003',
        name: 'TCS NQT Practice Series',
        description: 'Practice for TCS National Qualifier Test with real-pattern questions.',
        organizer: 'TCS',
        organizerType: 'COMPANY',
        level: 'ADVANCED',
        status: 'UPCOMING',
        startDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
        endDate: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000),
        registrationDeadline: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
        prizePool: 'Job Referral',
        maxParticipants: 2000,
        duration: 60,
        questionsCount: 40,
        tags: ['TCS', 'placement', 'company'],
      },
    }),
    prisma.tournament.upsert({
      where: { id: 'tournament-004' },
      update: {},
      create: {
        id: 'tournament-004',
        name: 'South India Reasoning Cup',
        description: 'Regional logical reasoning competition for students across South India.',
        organizer: 'AptiIQ Regional',
        organizerType: 'REGION',
        level: 'INTERMEDIATE',
        status: 'COMPLETED',
        startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
        endDate: new Date(now.getTime() - 23 * 24 * 60 * 60 * 1000),
        registrationDeadline: new Date(now.getTime() - 32 * 24 * 60 * 60 * 1000),
        prizePool: '₹10,000',
        maxParticipants: 3000,
        duration: 60,
        questionsCount: 45,
        tags: ['reasoning', 'regional', 'completed'],
      },
    }),
  ]);
  console.log('✅ Sample tournaments created');

  // Seed lessons for all chapters
  await seedLessons();

  console.log('🎉 Seeding completed!');
  console.log('\n📝 Development demo accounts (do not use in production):');
  console.log(`Admin: admin@aptiq.com / ${adminPasswordPlain}`);
  console.log(`Student: student@test.com / ${studentPasswordPlain}`);
  console.log(`Teacher: teacher@aptiq.com / ${teacherPasswordPlain}`);
  console.log('Set SEED_ADMIN_PASSWORD, SEED_STUDENT_PASSWORD, and SEED_TEACHER_PASSWORD to choose your own.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
