export interface User {
  id: string;
  email: string;
  name: string;
  college?: string;
  linkedIn?: string;
  profilePicture?: string;
  role: 'student' | 'teacher' | 'admin';
  badges: Badge[];
  createdAt: string;
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  criteriaType?: string;
  earnedAt: string;
}

export interface DashboardStats {
  currentStreak: number;
  totalTests: number;
  accuracy: number;
  weakestSubject: string;
  recentActivity: Activity[];
  badges: Badge[];
}

export interface Activity {
  id: string;
  type: 'test' | 'lesson' | 'achievement';
  title: string;
  timestamp: string;
  score?: number;
}

export interface Subject {
  id: string;
  name: string;
  icon: string;
  description?: string | null;
  chaptersCount: number;
  totalLessons: number;
  completedLessons: number;
  progress: number;
}

export type CurriculumTestScope =
  | { type: 'DOMAIN'; subjectId: string }
  | { type: 'UNIT'; unitId: string }
  | { type: 'TOPIC'; topicId: string }
  | { type: 'TOPICS'; topicIds: string[] }
  | { type: 'LEGACY_CHAPTER'; chapterId: string; subjectId?: string }
  | { type: 'ALL' };

export interface CurriculumTopic {
  id: string; key: string; name: string; description: string | null;
  priority: 'CORE' | 'NEXT' | 'EXAM_SPECIFIC'; orderIndex: number; isOptional: boolean;
  aliases: string[]; lessonCount: number; completedLessons: number; progress: number;
  questionCount: number; links: Array<{ type: string; topicId: string; topicName: string; unitName: string; domainKey: string | null; domainName: string }>;
}
export interface CurriculumUnit { id: string; key: string; name: string; description: string | null; orderIndex: number; topics: CurriculumTopic[]; }
export interface CurriculumDomain {
  id: string; key: string | null; name: string; subjectName: string; description: string | null; icon: string;
  orderIndex: number; unclassifiedQuestionCount: number; questionCount: number; units: CurriculumUnit[];
  topicCount: number; lessonCount: number; completedLessons: number; progress: number;
  legacyChapters: Array<{ id: string; name: string; description: string | null; orderIndex: number; lessonCount: number; questionCount: number }>;
}
export interface CurriculumTopicLessons {
  topic: { id: string; key: string; name: string; unitId: string; unitName: string; domainId: string; domainKey: string | null; domainName: string };
  lessons: Lesson[];
}

export interface Chapter {
  id: string;
  subjectId: string;
  subject?: { id: string; name: string };
  name: string;
  description?: string | null;
  lessonsCount: number;
  progress: number;
  order: number;
}

export interface Lesson {
  id: string;
  chapterId: string;
  name: string;
  content: string;
  duration: number;
  completed: boolean;
  order: number;
  topicId?: string | null;
  topicOrderIndex?: number | null;
  videoUrl?: string;
  quiz?: Quiz;
  chapter?: {
    name?: string;
    description?: string | null;
    subjectId: string;
    subject?: { id?: string; name?: string };
  } | null;
}

export interface Quiz {
  id: string;
  questions: Question[];
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  subject?: string;
}

export interface Test {
  id: string;
  name: string;
  duration: number;
  questions: Question[];
  totalMarks: number;
}

export interface TestSession {
  testId: string;
  startTime: number;
  answers: Record<string, number>;
  markedForReview: Set<string>;
  violations: number;
  isFullscreen: boolean;
}

export interface TestResult {
  id: string;
  testId: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  timeTaken: number;
  subjectBreakdown: SubjectScore[];
  answers: Record<string, number>;
  completedAt: string;
}

export interface SubjectScore {
  subject: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  college: string;
  score: number;
  testsCompleted: number;
  accuracy: number;
  profilePicture?: string;
}

export interface AnalyticsData {
  subjectAccuracy: { subject: string; accuracy: number }[];
  performanceOverTime: { date: string; score: number }[];
  strengthWeakness: { label: string; value: number }[];
  avgTimePerQuestion: number;
}

export type FilterType = 'national' | 'college';

export interface Tournament {
  id: string;
  name: string;
  description: string;
  organizer: string;
  organizerType: 'world' | 'country' | 'region' | 'state' | 'company' | 'college';
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  participants: number;
  maxParticipants?: number;
  prizePool: string;
  prizes: Prize[];
  eligibility: string;
  duration: number; // in minutes
  questionsCount: number;
  isRegistered: boolean;
  thumbnail?: string;
  tags: string[];
}

export interface Prize {
  position: string;
  reward: string;
  badge?: string;
}

export interface TournamentResult {
  tournamentId: string;
  userId: string;
  rank: number;
  score: number;
  accuracy: number;
  timeTaken: number;
  prize?: string;
  badge?: Badge;
}

export interface TournamentLeaderboard {
  tournamentId: string;
  entries: TournamentLeaderboardEntry[];
  userRank?: number;
}

export interface TournamentLeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  college?: string;
  country?: string;
  state?: string;
  score: number;
  accuracy: number;
  timeTaken: number;
  profilePicture?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'achievement';
  icon: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  testActivity: boolean;
  classUpdates: boolean;
  achievements: boolean;
  general: boolean;
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  role: string;
  hasPassword: boolean;
  college?: string;
  profilePictureUrl?: string;
  linkedinUrl?: string;
  timezone?: string;
  notificationPreferences?: NotificationPreferences;
  currentStreak: number;
  longestStreak: number;
  createdAt: string;
  badges: Badge[];
  stats: { totalTests: number; completedLessons: number };
}

export interface ProfileActivityDay {
  date: string;
  count: number;
  tests: number;
  lessons: number;
}

export interface ProfileLessonHistoryItem {
  id: string;
  name: string;
  chapter: string;
  subject: string;
  completedAt: string;
}

export interface TestHistoryItem {
  id: string;
  testType: string;
  isClassTest?: boolean;
  subject: string | null;
  chapter: string | null;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  completedAt: string | null;
  scopeType?: string | null;
  scopeName?: string | null;
  topicNames?: string[];
}

export interface TeacherAnalytics {
  totalStudents: number;
  totalTests: number;
  totalSubmissions: number;
  avgScore: number;
  completionRate: number;
  scoreDistribution: { excellent: number; good: number; needHelp: number };
  topPerformers: Array<{ id: string; name: string; avgScore: number; testsCompleted: number }>;
  needingAttention: Array<{ id: string; name: string; avgScore: number; testsCompleted: number }>;
  weeklyTrend: Array<{ week: string; submissions: number; avgScore: number }>;
}

export interface StudentClass {
  id: string;
  name: string;
  subject: string | null;
  code: string;
  description: string | null;
  teacherName: string;
  teacherEmail: string;
  studentsCount: number;
  testsCount: number;
  materialsCount: number;
  joinedAt: string;
}

export interface TestDetailQuestion {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  difficulty?: string;
  correctAnswer?: string;
  explanation?: string | null;
  subject?: { name: string } | null;
  chapter?: { name: string } | null;
}

export interface TestDetailAnswer {
  id: string;
  questionId: string;
  selectedAnswer: string | null;
  isCorrect: boolean | null;
  question: TestDetailQuestion;
}

export interface TestDetail {
  id: string;
  testType: string;
  totalQuestions: number;
  durationSeconds: number | null;
  expiresAt?: string | null;
  status: string;
  score: string | number | null;
  correctAnswers: number | null;
  incorrectAnswers: number | null;
  completedAt: string | null;
  subject?: { name: string } | null;
  chapter?: { name: string } | null;
  testAnswers: TestDetailAnswer[];
}

export interface TestSubmissionEvent {
  id: string;
  testId: string;
  studentId: string;
  score: number | string | null;
  totalMarks: number;
  submittedAt: string;
}

export interface TestGradedEvent {
  id: string;
  testId: string;
  score: number | string | null;
  totalMarks: number;
  isGraded: boolean;
}

export interface TournamentUpdateEvent {
  type: string;
  participantCount?: number;
}
