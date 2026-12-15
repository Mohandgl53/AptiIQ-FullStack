import axios from 'axios';
import { API_BASE_URL } from '../shared/constants';
import { useAuthStore } from '../features/auth/store/authStore';
import { clearAuthSession, getAccessToken, getRefreshToken, getValidAccessToken, isAuthSessionExpired, refreshAuthAccessToken, startAuthSession } from '../features/auth/session';
import type {
  Chapter,
  DashboardStats,
  Lesson,
  NotificationItem,
  ProfileActivityDay,
  ProfileLessonHistoryItem,
  Profile,
  StudentClass,
  Subject,
  TeacherAnalytics,
  TestDetail,
  TestHistoryItem,
  CurriculumDomain,
  CurriculumTopicLessons,
  CurriculumTestScope,
} from '../shared/types';

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // Render's free tier can take up to a minute to wake from sleep, so give
  // requests enough room for a cold start instead of failing at 10s.
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const resolveProfilePictureUrl = (value: string | null | undefined): string | undefined => {
  if (!value) return undefined;
  try {
    // Older uploads may already be stored as `/uploads/...` paths. Resolve
    // those against the API origin instead of the frontend origin.
    return new URL(value, API_BASE_URL).toString();
  } catch {
    return undefined;
  }
};

const clearExpiredSession = () => {
  useAuthStore.getState().logout();
  if (window.location.pathname !== '/login') window.location.href = '/login';
};

const isAuthEndpoint = (url?: string) => /\/auth\/(?:login|register|google|refresh|logout)(?:[/?]|$)/.test(url || '');

// Request interceptor
apiClient.interceptors.request.use(
  async (config) => {
    if (isAuthEndpoint(config.url)) return config;

    const token = getAccessToken();
    const refreshToken = getRefreshToken();
    if (!token && !refreshToken) return config;

    if (isAuthSessionExpired()) {
      clearExpiredSession();
      return Promise.reject(new Error('Your session has expired. Please sign in again.'));
    }

    // Refresh shortly before JWT expiry so concurrent dashboard requests do not
    // first fail with 401 and then race separate refresh calls.
    const validToken = await getValidAccessToken();
    const tokenToUse = validToken || token;
    if (tokenToUse) {
      config.headers.Authorization = `Bearer ${tokenToUse}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response.data?.data || response.data, // Extract data from backend response format
  async (error) => {
    const originalRequest = error.config;
    
    // Handle 401 and try to refresh token
    if (error.response?.status === 401 && originalRequest && !isAuthEndpoint(originalRequest.url) && !originalRequest._retry) {
      originalRequest._retry = true;

      if (isAuthSessionExpired()) {
        clearExpiredSession();
        return Promise.reject(new Error('Your session has expired. Please sign in again.'));
      }

      const accessToken = await refreshAuthAccessToken();
      if (!accessToken) {
        clearExpiredSession();
        return Promise.reject(error);
      }

      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient(originalRequest);
    }
    
    return Promise.reject(error);
  }
);

// Helper to make typed API calls
async function apiGet<T>(url: string): Promise<T> {
  const response = await apiClient.get(url);
  return response as unknown as T;
}

async function apiPost<T>(url: string, data?: unknown): Promise<T> {
  const response = await apiClient.post(url, data);
  return response as unknown as T;
}

async function apiPut<T>(url: string, data?: unknown): Promise<T> {
  const response = await apiClient.put(url, data);
  return response as unknown as T;
}

async function apiDelete<T>(url: string): Promise<T> {
  const response = await apiClient.delete(url);
  return response as unknown as T;
}

// Real API implementation
export const api = {
  auth: {
    login: async (data: { email: string; password: string }) => {
      const response = await apiPost<{ 
        user: { 
          id: string; 
          email: string; 
          name: string; 
          role: string; 
          college?: string; 
          profilePictureUrl?: string;
          linkedinUrl?: string;
          timezone?: string;
          currentStreak: number;
          longestStreak: number;
          createdAt: string;
          badges: Array<{ 
            id: string; 
            name: string; 
            icon: string; 
            description: string; 
            earnedAt: string 
          }>;
        }; 
        accessToken: string; 
        refreshToken: string;
      }>('/auth/login', data);
      
      // Store tokens
      if (response.accessToken) {
        startAuthSession(response.accessToken, response.refreshToken);
      }
      
      // Normalize role to lowercase and return user with proper type
      return {
        id: response.user.id,
        email: response.user.email,
        name: response.user.name,
        role: response.user.role.toLowerCase() as 'student' | 'teacher' | 'admin',
        college: response.user.college,
        profilePicture: resolveProfilePictureUrl(response.user.profilePictureUrl),
        linkedIn: response.user.linkedinUrl,
        badges: response.user.badges,
        createdAt: response.user.createdAt,
      };
    },
    
    register: async (data: { email: string; password: string; name: string; college?: string; role?: string }) => {
      const response = await apiPost<{ 
        user: { 
          id: string; 
          email: string; 
          name: string; 
          role: string; 
          college?: string; 
          profilePictureUrl?: string;
          linkedinUrl?: string;
          timezone?: string;
          currentStreak: number;
          longestStreak: number;
          createdAt: string;
          badges: Array<{ 
            id: string; 
            name: string; 
            icon: string; 
            description: string; 
            earnedAt: string 
          }>;
        }; 
        accessToken: string; 
        refreshToken: string;
      }>('/auth/register', data);
      
      // Store tokens
      if (response.accessToken) {
        startAuthSession(response.accessToken, response.refreshToken);
      }
      
      // Normalize role to lowercase and return user with proper type
      return {
        id: response.user.id,
        email: response.user.email,
        name: response.user.name,
        role: response.user.role.toLowerCase() as 'student' | 'teacher' | 'admin',
        college: response.user.college,
        profilePicture: resolveProfilePictureUrl(response.user.profilePictureUrl),
        linkedIn: response.user.linkedinUrl,
        badges: response.user.badges,
        createdAt: response.user.createdAt,
      };
    },
    
    logout: async () => {
      const refreshToken = getRefreshToken();
      try {
        if (refreshToken) {
          await apiClient.post('/auth/logout', { refreshToken });
        }
      } finally {
        clearAuthSession();
      }
    },

    googleLogin: async (idToken: string, role?: 'student' | 'teacher', intent: 'login' | 'register' = 'login') => {
      const response = await apiPost<{
        user: {
          id: string; email: string; name: string; role: string;
          college?: string; profilePictureUrl?: string; linkedinUrl?: string;
          timezone?: string; currentStreak: number; longestStreak: number;
          createdAt: string;
          badges: Array<{ id: string; name: string; icon: string; description: string; earnedAt: string }>;
        };
        accessToken: string;
        refreshToken: string;
      }>('/auth/google', { idToken, intent, ...(role ? { role } : {}) });

      if (response.accessToken) {
        startAuthSession(response.accessToken, response.refreshToken);
      }

      return {
        id: response.user.id,
        email: response.user.email,
        name: response.user.name,
        role: response.user.role.toLowerCase() as 'student' | 'teacher' | 'admin',
        college: response.user.college,
        profilePicture: resolveProfilePictureUrl(response.user.profilePictureUrl),
        linkedIn: response.user.linkedinUrl,
        badges: response.user.badges,
        createdAt: response.user.createdAt,
      };
    },
  },
  
  dashboard: {
    getStats: async () => {
      return apiGet<DashboardStats & {
        longestStreak: number;
        completedLessons: number;
        enrolledClasses: number;
        recentTests: Array<{ id: string; testType: string; subject: string | null; score: number; completedAt: string | null }>;
      }>('/student/dashboard');
    },
  },
  
  subjects: {
    getAll: async () => {
      return apiGet<Subject[]>('/learning/subjects');
    },
  },

  curriculum: {
    getAll: async () => apiGet<CurriculumDomain[]>('/learning/curriculum'),
    getTopicLessons: async (topicId: string) => apiGet<CurriculumTopicLessons>(`/learning/curriculum/topics/${topicId}/lessons`),
  },
  
  chapters: {
    getBySubject: async (subjectId: string) => {
      return apiGet<Chapter[]>(`/learning/subjects/${subjectId}/chapters`);
    },
  },
  
  lessons: {
    getByChapter: async (chapterId: string) => {
      return apiGet<Lesson[]>(`/learning/chapters/${chapterId}/lessons`);
    },
    
    getById: async (lessonId: string) => {
      return apiGet<Lesson>(`/learning/lessons/${lessonId}`);
    },
    
    markComplete: async (lessonId: string) => {
      return apiPost<unknown>(`/learning/lessons/${lessonId}/complete`);
    },

    getProgress: async () => {
      return apiGet<unknown[]>('/learning/progress');
    },

    createLesson: async (chapterId: string, data: { name: string; content: string; orderIndex?: number }) => {
      return apiPost<unknown>(`/learning/chapters/${chapterId}/lessons`, data);
    },
  },
  
  tests: {
    start: async (testType: string, subjectId?: string, chapterId?: string, questionCount?: number, scope?: CurriculumTestScope) => {
      return apiPost<unknown>('/tests/start', {
        testType,
        subjectId,
        chapterId,
        questionCount: questionCount || 15,
        scope,
      });
    },
    
    getById: async (testId: string) => {
      return apiGet<TestDetail>(`/tests/${testId}`);
    },
    
    saveAnswer: async (testId: string, questionId: string, selectedAnswer: string, markedForReview: boolean, timeSpent: number) => {
      return apiPost<unknown>(`/tests/${testId}/answer`, {
        questionId,
        selectedAnswer,
        markedForReview,
        timeSpent,
      });
    },
    
    submit: async (testId: string, answers?: Record<string, string>) => {
      return apiPost<{
        id: string;
        testType: string;
        score: string | number | null;
        totalQuestions: number;
        correctAnswers: number | null;
        incorrectAnswers: number | null;
        durationSeconds: number | null;
        status: string;
        completedAt: string | null;
        subject?: { name: string } | null;
        testAnswers: Array<{
          id: string;
          questionId: string;
          selectedAnswer: string | null;
          isCorrect: boolean | null;
          question: {
            id: string;
            questionText: string;
            optionA: string;
            optionB: string;
            optionC: string;
            optionD: string;
            correctAnswer: string;
            explanation?: string | null;
            difficulty?: string;
            subject?: { name: string } | null;
          };
        }>;
      }>(`/tests/${testId}/submit`, answers ? { answers } : undefined);
    },
    
    recordViolation: async (testId: string, violationType: string) => {
      return apiPost<unknown>(`/tests/${testId}/violation`, {
        violationType,
      });
    },
    
    getResult: async (testId: string) => {
      return apiGet<{
        id: string;
        testType: string;
        score: string | number | null;
        totalQuestions: number;
        correctAnswers: number | null;
        incorrectAnswers: number | null;
        durationSeconds: number | null;
        status: string;
        completedAt: string | null;
        scopeType?: string | null;
        scopeNameSnapshot?: string | null;
        subject?: { name: string } | null;
        chapter?: { name: string } | null;
        testAnswers: Array<{
          id: string;
          questionId: string;
          selectedAnswer: string | null;
          isCorrect: boolean | null;
          topicId?: string | null;
          topicNameSnapshot?: string | null;
          topic?: { id: string; name: string } | null;
          question: {
            id: string;
            questionText: string;
            optionA: string;
            optionB: string;
            optionC: string;
            optionD: string;
            correctAnswer: string;
            explanation?: string | null;
            difficulty?: string;
            subject?: { name: string } | null;
            chapter?: { name: string } | null;
          };
        }>;
      }>(`/tests/${testId}`);
    },
    
    getUserHistory: async (limit: number = 10) => {
      return apiGet<unknown[]>(`/tests/user/history?limit=${limit}`);
    },
  },
  
  leaderboard: {
    get: async (filter: 'national' | 'college' = 'national') => {
      if (filter === 'college') {
        return apiGet<{
          entries: Array<{ rank: number; userId: string; name: string; college: string; profilePicture: string | null; score: number; testsCompleted: number; accuracy: number }>;
          myEntry: { rank: number; userId: string; name: string; college: string; score: number; testsCompleted: number; accuracy: number } | null;
          totalParticipants: number;
        }>('/leaderboard/college');
      }
      return apiGet<{
        entries: Array<{ rank: number; userId: string; name: string; college: string; profilePicture: string | null; score: number; testsCompleted: number; accuracy: number }>;
        myEntry: { rank: number; userId: string; name: string; college: string; score: number; testsCompleted: number; accuracy: number } | null;
        totalParticipants: number;
      }>('/leaderboard/global');
    },
  },
  
  analytics: {
    get: async () => {
      return apiGet<{
        totalTests: number;
        averageScore: number;
        highestScore: number;
        lowestScore: number;
        totalTimeSpentMinutes: number;
        subjectPerformance: Array<{ subject: string; tests: number; avgScore: number; bestScore: number }>;
        performanceOverTime: Array<{ date: string; score: number; testType: string; subject: string | null }>;
        difficultyBreakdown: { EASY: number; MEDIUM: number; HARD: number };
        recentTests: Array<{
          id: string; testType: string; isTeacherTest: boolean;
          subject: string | null; chapter: string | null;
          scopeType?: string | null; scopeName?: string | null; topicNames?: string[];
          score: number; totalQuestions: number; correctAnswers: number;
          incorrectAnswers: number; durationSeconds: number | null; completedAt: string | null;
        }>;
      }>('/analytics/student');
    },
  },
  
  profile: {
    get: async () => {
      const profile = await apiGet<Profile>('/profile');
      return { ...profile, profilePictureUrl: resolveProfilePictureUrl(profile.profilePictureUrl) };
    },

    update: async (data: Record<string, unknown>) => {
      const profile = await apiPut<Profile>('/profile', data);
      return { ...profile, profilePictureUrl: resolveProfilePictureUrl(profile.profilePictureUrl) };
    },

    changePassword: async (currentPassword: string | undefined, newPassword: string) => {
      return apiPut<unknown>('/profile/password', { currentPassword, newPassword });
    },

    deleteAccount: async (data: { password?: string; confirmation: string }) => {
      const response = await apiClient.delete('/profile/account', { data });
      return response as unknown as { deleted: boolean };
    },

    exportData: async () => {
      const response = await apiClient.get('/profile/export', { responseType: 'blob' });
      return response as unknown as Blob;
    },

    getStats: async () => {
      return apiGet<{
        totalTests: number;
        averageScore: number;
        completedLessons: number;
        currentStreak: number;
        longestStreak: number;
        subjectAccuracy: Array<{ subject: string; accuracy: number; testsCount: number }>;
        topicStrengths: Array<{ id: string; topic: string; subject: string; completedLessons: number; totalLessons: number; testsCount: number; questionsCount: number; averageScore: number | null }>;
        performanceOverTime: Array<{ date: string; score: number }>;
      }>('/profile/stats');
    },

    getTestHistory: async (limit = 10) => {
      return apiGet<TestHistoryItem[]>(`/profile/test-history?limit=${limit}`);
    },

    getLessonHistory: async (limit = 20) => {
      return apiGet<ProfileLessonHistoryItem[]>(`/profile/lesson-history?limit=${limit}`);
    },

    getActivity: async (year: number) => {
      return apiGet<{ year: number; activities: ProfileActivityDay[]; totalActivities: number; activeDays: number }>(`/profile/activity?year=${year}`);
    },
  },
  
  tournaments: {
    getAll: async (organizerType?: string, status?: string) => {
      const params = new URLSearchParams();
      if (organizerType && organizerType !== 'all') params.set('organizerType', organizerType);
      if (status && status !== 'all') params.set('status', status);
      const qs = params.toString();
      return apiGet<Array<{
        id: string;
        name: string;
        description: string;
        organizer: string;
        organizerType: string;
        level: string;
        status: string;
        startDate: string;
        endDate: string;
        registrationDeadline: string;
        prizePool: string;
        maxParticipants?: number;
        duration: number;
        questionsCount: number;
        tags: string[];
        participants: number;
        isRegistered: boolean;
      }>>(`/tournaments${qs ? `?${qs}` : ''}`);
    },

    getById: async (id: string) => {
      return apiGet<{
        id: string;
        name: string;
        description: string;
        organizer: string;
        organizerType: string;
        level: string;
        status: string;
        startDate: string;
        endDate: string;
        registrationDeadline: string;
        prizePool: string;
        maxParticipants?: number;
        duration: number;
        questionsCount: number;
        tags: string[];
        participants: number;
        isRegistered: boolean;
      }>(`/tournaments/${id}`);
    },

    register: async (tournamentId: string) => {
      return apiPost<{ message: string }>(`/tournaments/${tournamentId}/register`);
    },

    getMyTournaments: async () => {
      return apiGet<Array<{
        id: string;
        registeredAt: string;
        score?: number;
        rank?: number;
        tournament: {
          id: string;
          name: string;
          status: string;
          startDate: string;
          endDate: string;
          prizePool: string;
        };
      }>>('/tournaments/my');
    },

    getLeaderboard: async (tournamentId: string) => {
      return apiGet<Array<{
        rank: number;
        userId: string;
        name: string;
        college?: string;
        score: number;
        completedAt?: string;
      }>>(`/tournaments/${tournamentId}/leaderboard`);
    },
  },

  upload: {
    profileImage: async (file: File, onProgress?: (percent: number) => void): Promise<{ fileUrl: string; fileName: string; size: number; mimeType: string }> => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await apiClient.post('/upload/profile-image', formData, {
        // Override apiClient's global JSON default so the browser sends a
        // multipart boundary and Multer can read the `file` part.
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60_000,
        onUploadProgress: (event) => {
          if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
        },
      });
      return response as unknown as { fileUrl: string; fileName: string; size: number; mimeType: string };
    },
    file: async (file: File): Promise<{ fileUrl: string; fileName: string; size: number; mimeType: string }> => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await apiClient.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const upload = response as unknown as { fileUrl: string; fileName: string; size: number; mimeType: string };
      return {
        ...upload,
        // Uploads return a path rooted at the API host, not the Vercel frontend host.
        fileUrl: new URL(upload.fileUrl, API_BASE_URL).toString(),
      };
    },
  },

  passwordReset: {
    requestReset: async (email: string) => {
      return apiPost<{ message: string }>('/auth/forgot-password', { email });
    },
    validateToken: async (token: string) => {
      return apiGet<{ valid: boolean; email: string }>(`/auth/reset-password/validate?token=${encodeURIComponent(token)}`);
    },
    resetPassword: async (token: string, newPassword: string) => {
      return apiPost<{ message: string }>('/auth/reset-password', { token, newPassword });
    },
  },

  notifications: {
    getAll: async () => {
      return apiGet<NotificationItem[]>('/notifications');
    },
    markRead: async (notificationId: string) => {
      return apiPut<unknown>(`/notifications/${notificationId}/read`);
    },
    markAllRead: async () => {
      return apiPut<unknown>('/notifications/read-all');
    },
    delete: async (notificationId: string) => {
      return apiDelete<unknown>(`/notifications/${notificationId}`);
    },
    deleteAll: async () => {
      return apiDelete<unknown>('/notifications');
    },
  },

  admin: {
    getStats: async () => {
      return apiGet<{
        totalUsers: number;
        totalStudents: number;
        totalTeachers: number;
        totalAdmins: number;
        blockedUsers: number;
        totalTests: number;
        completedPracticeTests: number;
        teacherTests: number;
        totalQuestions: number;
        totalSubjects: number;
        totalUnits: number;
        totalTopics: number;
        totalLessons: number;
        unclassifiedQuestions: number;
        unclassifiedLessons: number;
        activeToday: number;
        testsInProgress: number;
        autoSubmittedTests: number;
        totalViolations: number;
        totalClasses: number;
      }>('/admin/stats');
    },
    getUsers: async (search?: string, role?: string) => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (role) params.set('role', role);
      const qs = params.toString();
      return apiGet<Array<{
        id: string;
        name: string;
        email: string;
        role: string;
        college?: string;
        createdAt: string;
        lockedUntil?: string | null;
        currentStreak: number;
        _count: { tests: number };
      }>>(`/admin/users${qs ? `?${qs}` : ''}`);
    },
    blockUser: async (userId: string) => apiPut<unknown>(`/admin/users/${userId}/block`),
    unblockUser: async (userId: string) => apiPut<unknown>(`/admin/users/${userId}/unblock`),
    deleteUser: async (userId: string) => apiDelete<unknown>(`/admin/users/${userId}`),
    getTests: async (filters: { status?: string; flagged?: boolean } = {}) => {
      const params = new URLSearchParams();
      if (filters.status) params.set('status', filters.status);
      if (filters.flagged) params.set('flagged', 'true');
      const qs = params.toString();
      return apiGet<Array<{
        id: string;
        testType: string;
        scopeType?: string | null;
        scopeNameSnapshot?: string | null;
        status: string;
        score?: string | number | null;
        totalQuestions: number;
        correctAnswers?: number | null;
        incorrectAnswers?: number | null;
        violationCount: number;
        startedAt: string;
        completedAt?: string | null;
        durationSeconds?: number | null;
        user: { id: string; name: string; email: string; role: string };
        _count: { testAnswers: number; violations: number };
      }>>(`/admin/tests${qs ? `?${qs}` : ''}`);
    },
    changeUserRole: async (userId: string, role: string) =>
      apiPut<unknown>(`/admin/users/${userId}/role`, { role }),
    getQuestions: async (subjectId?: string, chapterId?: string, difficulty?: string, filters: { unitId?: string; topicId?: string; unclassified?: boolean } = {}) => {
      const params = new URLSearchParams();
      if (subjectId) params.set('subjectId', subjectId);
      if (chapterId) params.set('chapterId', chapterId);
      if (difficulty) params.set('difficulty', difficulty);
      if (filters.unitId) params.set('unitId', filters.unitId);
      if (filters.topicId) params.set('topicId', filters.topicId);
      if (filters.unclassified) params.set('unclassified', 'true');
      const qs = params.toString();
      return apiGet<Array<{
        id: string;
        questionText: string;
        optionA: string;
        optionB: string;
        optionC: string;
        optionD: string;
        correctAnswer: string;
        difficulty: string;
        explanation?: string;
        subject: { id: string; name: string };
        chapter?: { id: string; name: string } | null;
        topicId?: string | null;
        topic?: { id: string; name: string; unit: { id: string; name: string } } | null;
      }>>(`/admin/questions${qs ? `?${qs}` : ''}`);
    },
    getLessonsForClassification: async (filters: { subjectId?: string; chapterId?: string; topicId?: string; unclassified?: boolean } = {}) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, String(value)); });
      return apiGet<Array<{ id: string; name: string; topicId: string | null; topicOrderIndex: number | null; chapter: { id: string; name: string; subjectId: string; subject: { id: string; name: string } }; topic: { id: string; name: string; unitId: string } | null }>>(`/admin/lessons/classification${params.size ? `?${params}` : ''}`);
    },
    setLessonTopic: async (lessonId: string, topicId: string | null, topicOrderIndex?: number) => apiPut<unknown>(`/admin/lessons/${lessonId}/topic`, { topicId, topicOrderIndex }),
    createQuestion: async (data: {
      subjectId: string;
      chapterId?: string;
      questionText: string;
      optionA: string;
      optionB: string;
      optionC: string;
      optionD: string;
      correctAnswer: string;
      difficulty: string;
      explanation?: string;
    }) => apiPost<unknown>('/admin/questions', data),
    updateQuestion: async (questionId: string, data: Record<string, unknown>) =>
      apiPut<unknown>(`/admin/questions/${questionId}`, data),
    deleteQuestion: async (questionId: string) =>
      apiDelete<unknown>(`/admin/questions/${questionId}`),
    getSubjects: async () =>
      apiGet<Array<{ id: string; name: string; icon?: string; _count: { chapters: number; questions: number } }>>('/admin/subjects'),
    getChaptersBySubject: async (subjectId: string) =>
      apiGet<Array<{ id: string; name: string; _count: { lessons: number; questions: number } }>>(`/admin/subjects/${subjectId}/chapters`),
  },
  
  // Teacher APIs
  teacher: {
    // Classes
    createClass: async (name: string, subject?: string, description?: string) => {
      return apiPost<unknown>('/teacher/classes', { name, subject, description });
    },
    
    getClasses: async () => {
      return apiGet<unknown[]>('/teacher/classes');
    },
    
    getClassById: async (classId: string) => {
      return apiGet<unknown>(`/teacher/classes/${classId}`);
    },
    
    addStudentToClass: async (classId: string, studentId: string) => {
      return apiPost<unknown>(`/teacher/classes/${classId}/students`, { studentId });
    },
    
    getClassStudents: async (classId: string) => {
      return apiGet<unknown[]>(`/teacher/classes/${classId}/students`);
    },
    
    getClassAnalytics: async (classId: string) => {
      return apiGet<unknown>(`/teacher/classes/${classId}/analytics`);
    },
    
    // Tests
    createTest: async (testData: {
      title: string;
      subject?: string;
      duration: number;
      totalMarks: number;
      classId?: string;
      questions: Array<{
        text: string;
        options: string[];
        correctAnswer: number;
        marks?: number;
      }>;
      startDate?: string;
      endDate?: string;
      isScheduled?: boolean;
    }) => {
      return apiPost<unknown>('/teacher/tests', testData);
    },
    
    getTests: async () => {
      return apiGet<unknown[]>('/teacher/tests');
    },
    
    getTestById: async (testId: string) => {
      return apiGet<unknown>(`/teacher/tests/${testId}`);
    },
    
    updateTest: async (testId: string, updates: Record<string, unknown>) => {
      return apiPut<unknown>(`/teacher/tests/${testId}`, updates);
    },
    
    deleteTest: async (testId: string) => {
      return apiDelete<unknown>(`/teacher/tests/${testId}`);
    },
    
    getTestSubmissions: async (testId: string) => {
      return apiGet<unknown[]>(`/teacher/tests/${testId}/submissions`);
    },
    
    getTestAnalytics: async (testId: string) => {
      return apiGet<unknown>(`/teacher/tests/${testId}/analytics`);
    },
    
    // Submissions
    gradeSubmission: async (submissionId: string, score: number, feedback?: string) => {
      return apiPost<unknown>(`/teacher/submissions/${submissionId}/grade`, { score, feedback });
    },
    
    // Students
    getStudentProgress: async (studentId: string) => {
      return apiGet<unknown[]>(`/teacher/students/${studentId}/progress`);
    },
    
    // Materials
    createMaterial: async (materialData: {
      title: string;
      description?: string;
      content?: string;
      fileUrl?: string;
      fileName?: string;
      type: 'NOTE' | 'DOCUMENT' | 'LINK' | 'VIDEO';
      category?: 'NOTE' | 'ANNOUNCEMENT';
      classId?: string;
    }) => {
      return apiPost<unknown>('/teacher/materials', materialData);
    },
    
    getMaterials: async (classId?: string, category?: string) => {
      const params = new URLSearchParams();
      if (classId) params.set('classId', classId);
      if (category) params.set('category', category);
      const qs = params.toString();
      return apiGet<unknown[]>(`/teacher/materials${qs ? `?${qs}` : ''}`);
    },

    deleteClass: async (classId: string) => {
      return apiDelete<unknown>(`/teacher/classes/${classId}`);
    },

    deleteMaterial: async (materialId: string) => {
      return apiDelete<unknown>(`/teacher/materials/${materialId}`);
    },

    getAnalytics: async () => {
      return apiGet<TeacherAnalytics>('/teacher/analytics');
    },
  },
  
  // Student APIs
  student: {
    joinClassByCode: async (code: string) => {
      return apiPost<unknown>('/student/classes/join', { code });
    },

    getMyClasses: async () => {
      return apiGet<Array<{
        id: string;
        name: string;
        subject: string | null;
        code: string;
        description: string | null;
        teacherName: string;
        joinedAt: string;
        testsAvailable: number;
        notesCount: number;
      }>>('/student/classes');
    },

    getClassById: async (classId: string) => {
      return apiGet<StudentClass>(`/student/classes/${classId}`);
    },

    getClassTests: async (classId: string) => {
      return apiGet<Array<{
        id: string;
        title: string;
        code: string;
        subject: string | null;
        duration: number;
        totalMarks: number;
        questionsCount: number;
        isScheduled: boolean;
        startDate: string | null;
        endDate: string | null;
        status: string;
        isAvailable: boolean;
        submission: { id: string; score: number; submittedAt: string; isGraded: boolean } | null;
      }>>(`/student/classes/${classId}/tests`);
    },

    getClassMaterials: async (classId: string) => {
      return apiGet<Array<{
        id: string;
        title: string;
        description: string | null;
        content: string | null;
        fileUrl: string | null;
        fileName: string | null;
        type: string;
        category: 'NOTE' | 'ANNOUNCEMENT';
        teacherName: string;
        createdAt: string;
      }>>(`/student/classes/${classId}/materials`);
    },

    submitTeacherTest: async (
      testId: string,
      answers: Record<string, string>,
      violationMeta?: { violationCount?: number; autoSubmitted?: boolean; violations?: Array<{ type: string; timestamp?: string }> }
    ) => {
      return apiPost<{
        id: string;
        score: number;
        totalMarks: number;
        correctAnswers: number;
        totalQuestions: number;
        percentage: number;
        submittedAt: string;
      }>(`/student/tests/${testId}/submit`, { answers, ...violationMeta });
    },

    recordViolation: async (testId: string, violationType: string) => {
      return apiPost<{ recorded: boolean; violationType: string }>(`/student/tests/${testId}/violation`, { violationType });
    },

    getTestResult: async (testId: string) => {
      return apiGet<unknown>(`/student/tests/${testId}/result`);
    },

    getTeacherTestQuestions: async (testId: string) => {
      return apiGet<{
        id: string;
        title: string;
        subject: string | null;
        duration: number;
        totalMarks: number;
        questions: Array<{
          id: string;
          questionText: string;
          optionA: string;
          optionB: string;
          optionC: string;
          optionD: string;
          marks: number;
          orderIndex: number;
        }>;
      }>(`/student/tests/${testId}/questions`);
    },

    leaveClass: async (classId: string) => {
      return apiDelete<unknown>(`/student/classes/${classId}/leave`);
    },
  },
};
