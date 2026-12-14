import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { StudentLayout } from './layouts/StudentLayout';
import { ProtectedRoute, PublicOnlyRoute } from './layouts/ProtectedRoute';
import { LandingPage } from '../features/landing/LandingPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';
import ProgressPage from '../features/dashboard/pages/ProgressPage';
import StudentAnalyticsPage from '../features/analytics/pages/AnalyticsPage';
import BadgesStreaksPage from '../features/achievements/pages/BadgesStreaksPage';
import { SkeletonCard } from '../shared/ui/Skeleton';

// Lazy loaded routes
const SubjectsPage = lazy(() => import('../features/learning/pages/SubjectsPage'));
const StartHerePage = lazy(() => import('../features/learning/pages/StartHerePage'));
const LearnDomainPage = lazy(() => import('../features/learning/pages/LearnDomainPage'));
const TopicLessonsPage = lazy(() => import('../features/learning/pages/TopicLessonsPage'));
const ExamPathsPage = lazy(() => import('../features/learning/pages/ExamPathsPage'));
const ChaptersPage = lazy(() => import('../features/learning/pages/ChaptersPage'));
const LessonsPage = lazy(() => import('../features/learning/pages/LessonsPage'));
const LessonDetailPage = lazy(() => import('../features/learning/pages/LessonDetailPage'));
const TestSelectionPage = lazy(() => import('../features/test-engine/pages/TestSelectionPage'));
const TestInstructionsPage = lazy(() => import('../features/test-engine/pages/TestInstructionsPage'));
const TestPage = lazy(() => import('../features/test-engine/pages/TestPage'));
const TestResultsPage = lazy(() => import('../features/test-engine/pages/TestResultsPage'));
const LeaderboardPage = lazy(() => import('../features/leaderboard/pages/LeaderboardPage'));
// Student hub routes imported eagerly to prevent layout jump on tab switch
const ProfilePage = lazy(() => import('../features/profile/pages/ProfilePage'));
const SettingsPage = lazy(() => import('../features/settings/pages/SettingsPage'));
const AdminPage = lazy(() => import('../features/admin/pages/AdminPage'));

const TournamentsPage = lazy(() => import('../features/tournaments/pages/TournamentsPage'));

const TeacherDashboard = lazy(() => import('../features/teacher/pages/TeacherDashboard'));
const StudentsPage = lazy(() => import('../features/teacher/pages/StudentsPage'));
const CreateTestPage = lazy(() => import('../features/teacher/pages/CreateTestPage'));
const CreateLessonPage = lazy(() => import('../features/teacher/pages/CreateLessonPage'));
const TeacherAnalyticsPage = lazy(() => import('../features/teacher/pages/TeacherAnalyticsPage'));
const TeacherTestResultsPage = lazy(() => import('../features/teacher/pages/TeacherTestResultsPage'));
const NotesPage = lazy(() => import('../features/teacher/pages/NotesPage'));
const ClassesPage = lazy(() => import('../features/teacher/pages/ClassesPage'));
const ClassDetailPage = lazy(() => import('../features/teacher/pages/ClassDetailPage'));
const GradeAssignmentsPage = lazy(() => import('../features/teacher/pages/GradeAssignmentsPage'));
const TeacherProfilePage = lazy(() => import('../features/teacher/pages/TeacherProfilePage'));
const MyClassesPage = lazy(() => import('../features/student/pages/MyClassesPage'));
const ClassTestsPage = lazy(() => import('../features/student/pages/ClassTestsPage'));
const ForgotPasswordPage = lazy(() => import('../features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../features/auth/pages/ResetPasswordPage'));
const BookFlipDemoPage = lazy(() => import('../features/demo/BookFlipDemoPage'));
const AnimatedNavigation = lazy(() => import('../features/demo/AnimatedNavigation'));
const StudentTeacherTestResultPage = lazy(() => import('../features/student/pages/StudentTeacherTestResultPage'));

const LoadingFallback = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
  </div>
);

export const AppRouter = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<PublicOnlyRoute><LandingPage /></PublicOnlyRoute>} />
      <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
      <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
      <Route path="/forgot-password" element={
        <Suspense fallback={<LoadingFallback />}><ForgotPasswordPage /></Suspense>
      } />
      <Route path="/reset-password" element={
        <Suspense fallback={<LoadingFallback />}><ResetPasswordPage /></Suspense>
      } />
      <Route path="/demo/book-flip" element={
        <Suspense fallback={<LoadingFallback />}><BookFlipDemoPage /></Suspense>
      } />
      <Route path="/demo/animated-nav" element={
        <Suspense fallback={<LoadingFallback />}><AnimatedNavigation /></Suspense>
      } />

      {/* Protected routes */}
      <Route element={<StudentLayout />}>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/dashboard"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <TeacherDashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/students"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <StudentsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/create-test"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <CreateTestPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/create-lesson"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <CreateLessonPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/analytics"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <TeacherAnalyticsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/test-results"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <TeacherTestResultsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/notes"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <NotesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/classes"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <ClassesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/classes/:classId"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <ClassDetailPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/grade"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <GradeAssignmentsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/profile"
          element={
            <ProtectedRoute requireTeacher>
              <Suspense fallback={<LoadingFallback />}>
                <TeacherProfilePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-classes"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <MyClassesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/classes/:classId/tests"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <ClassTestsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/progress"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <ProgressPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/subjects"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <SubjectsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="/learn/start-here" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><StartHerePage /></Suspense></ProtectedRoute>} />
        <Route path="/learn/exam-paths" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><ExamPathsPage /></Suspense></ProtectedRoute>} />
        <Route path="/learn/:domainId" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><LearnDomainPage /></Suspense></ProtectedRoute>} />
        <Route path="/learn/topics/:topicId/lessons" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><TopicLessonsPage /></Suspense></ProtectedRoute>} />
        <Route
          path="/subjects/:id/chapters"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <ChaptersPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/chapters/:id/lessons"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <LessonsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/lessons/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <LessonDetailPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/test"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <TestSelectionPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/test/instructions"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <TestInstructionsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/test/active"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <TestPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/test/:id/results"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <TestResultsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <LeaderboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/tournaments"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <TournamentsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/badges"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <BadgesStreaksPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <StudentAnalyticsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <ProfilePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingFallback />}>
                <SettingsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Admin route - standalone without navbar */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <Suspense fallback={<LoadingFallback />}>
              <AdminPage />
            </Suspense>
          </ProtectedRoute>
        }
      />

      {/* Student teacher-test result — reuses TestResultsPage via student API */}
      <Route
        path="/student/tests/:id/result"
        element={
          <ProtectedRoute>
            <Suspense fallback={<LoadingFallback />}>
              <StudentTeacherTestResultPage />
            </Suspense>
          </ProtectedRoute>
        }
      />

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
