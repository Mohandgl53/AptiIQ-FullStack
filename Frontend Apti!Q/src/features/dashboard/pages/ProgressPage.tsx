import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { useNavigate } from 'react-router-dom';
import { DashboardNav } from '../components/DashboardNav';
import { api } from '../../../services/api';

interface LessonProgressEntry {
  id: string;
  completed: boolean;
  completedAt: string | null;
  lesson: {
    id: string;
    name: string;
    orderIndex: number;
    chapter: {
      id: string;
      name: string;
      orderIndex: number;
      subject: {
        id: string;
        name: string;
        icon: string | null;
      };
    };
  };
}

interface SubjectProgress {
  id: string;
  name: string;
  icon: string;
  completedLessons: number;
  totalLessons: number;
  progress: number;
  chapters: ChapterProgress[];
}

interface ChapterProgress {
  id: string;
  name: string;
  completedLessons: number;
  totalLessons: number;
  progress: number;
}

const SUBJECT_ICONS: Record<string, string> = {
  'Quantitative Aptitude': '🔢',
  'Logical Reasoning': '🧩',
  'Verbal Ability': '📖',
  'Data Interpretation': '📊',
};

const ProgressPage = () => {
  const navigate = useNavigate();

  // Get completed lessons from the progress endpoint
  const { data: progressData = [], isLoading: progressLoading } = useQuery({
    queryKey: ['learning-progress'],
    queryFn: () => api.lessons.getProgress() as Promise<LessonProgressEntry[]>,
  });

  // Get all subjects to know total lessons
  const { data: subjects = [], isLoading: subjectsLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.subjects.getAll() as Promise<Array<{ id: string; name: string; icon: string | null; _count: { chapters: number } }>>,
  });

  const isLoading = progressLoading || subjectsLoading;

  // Build subject progress from completed lessons
  const subjectProgressMap: Record<string, SubjectProgress> = {};
  const chapterLessonTotals: Record<string, number> = {};

  for (const entry of progressData) {
    const subject = entry.lesson.chapter.subject;
    const chapter = entry.lesson.chapter;

    if (!subjectProgressMap[subject.id]) {
      subjectProgressMap[subject.id] = {
        id: subject.id,
        name: subject.name,
        icon: SUBJECT_ICONS[subject.name] || subject.icon || '📚',
        completedLessons: 0,
        totalLessons: 0,
        progress: 0,
        chapters: [],
      };
    }

    const subj = subjectProgressMap[subject.id];
    subj.completedLessons++;

    let chap = subj.chapters.find(c => c.id === chapter.id);
    if (!chap) {
      chap = { id: chapter.id, name: chapter.name, completedLessons: 0, totalLessons: 0, progress: 0 };
      subj.chapters.push(chap);
    }
    chap.completedLessons++;
    chapterLessonTotals[chapter.id] = (chapterLessonTotals[chapter.id] || 0);
  }

  const detailedProgress = Object.values(subjectProgressMap);

  const totalCompletedLessons = progressData.length;
  const overallProgress = detailedProgress.length > 0
    ? Math.round(detailedProgress.reduce((acc, s) => acc + s.progress, 0) / detailedProgress.length)
    : 0;

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <DashboardNav />
        <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          <SkeletonCard />
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <DashboardNav />
      <div className="flex-1 space-y-4 sm:space-y-6 lg:space-y-8 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary mb-1 sm:mb-2">📚 Learning Progress</h1>
          <p className="text-xs sm:text-sm text-gray-600">Track your subject and lesson completion</p>
        </motion.div>

        {/* Overall Progress */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-gradient-to-br from-primary/5 to-secondary/5">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-primary mb-2">Overall Learning Progress</h2>
                <p className="text-sm sm:text-base text-gray-600">Your cumulative progress across all subjects</p>
              </div>
              <div className="text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring' }} className="text-4xl sm:text-5xl lg:text-6xl font-bold text-primary">
                  {overallProgress}%
                </motion.div>
                <p className="text-xs sm:text-sm text-gray-600 mt-2">Complete</p>
              </div>
            </div>

            <div className="bg-gray-200 rounded-full h-3 sm:h-4 mb-4 sm:mb-6">
              <motion.div initial={{ width: 0 }} animate={{ width: `${overallProgress}%` }} transition={{ duration: 1.5, delay: 0.5 }} className="bg-gradient-to-r from-primary to-secondary h-3 sm:h-4 rounded-full" />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="text-center p-3 sm:p-4 bg-white rounded-lg">
                <p className="text-2xl sm:text-3xl font-bold text-primary">{subjects.length}</p>
                <p className="text-xs sm:text-sm text-gray-600">Subjects</p>
              </div>
              <div className="text-center p-3 sm:p-4 bg-white rounded-lg">
                <p className="text-2xl sm:text-3xl font-bold text-green-600">{detailedProgress.reduce((a, s) => a + s.chapters.length, 0)}</p>
                <p className="text-xs sm:text-sm text-gray-600">Chapters Started</p>
              </div>
              <div className="text-center p-3 sm:p-4 bg-white rounded-lg">
                <p className="text-2xl sm:text-3xl font-bold text-blue-600">{totalCompletedLessons}</p>
                <p className="text-xs sm:text-sm text-gray-600">Lessons Done</p>
              </div>
              <div className="text-center p-3 sm:p-4 bg-white rounded-lg">
                <p className="text-2xl sm:text-3xl font-bold text-purple-600">{overallProgress}%</p>
                <p className="text-xs sm:text-sm text-gray-600">Completion Rate</p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Subject Progress */}
        <div>
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-primary mb-4 sm:mb-6">Subject-wise Progress</h2>

          {detailedProgress.length === 0 ? (
            <Card className="text-center py-12">
              <p className="text-5xl mb-4">📚</p>
              <h3 className="text-xl font-bold text-primary mb-2">No lessons completed yet</h3>
              <p className="text-gray-600 mb-6">Start learning to track your progress here</p>
              <Button variant="primary" onClick={() => navigate('/subjects')}>Browse Subjects</Button>
            </Card>
          ) : (
            <div className="space-y-4 sm:space-y-6">
              {detailedProgress.map((subject, index) => (
                <motion.div key={subject.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + index * 0.1 }}>
                  <Card hover className="cursor-pointer" onClick={() => navigate(`/subjects/${subject.id}/chapters`)}>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 mb-4">
                      <div className="text-4xl sm:text-5xl flex-shrink-0">{subject.icon}</div>
                      <div className="flex-1 w-full">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                          <div>
                            <h3 className="text-lg sm:text-xl font-bold text-primary">{subject.name}</h3>
                            <p className="text-xs sm:text-sm text-gray-600">{subject.chapters.length} chapters started • {subject.completedLessons} lessons done</p>
                          </div>
                          <Badge variant={subject.progress >= 75 ? 'success' : subject.progress >= 50 ? 'warning' : 'default'} className="text-base sm:text-lg px-3 sm:px-4 py-1 sm:py-2">
                            {subject.progress}%
                          </Badge>
                        </div>
                        <div className="bg-gray-200 rounded-full h-2 sm:h-3 mb-4">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${subject.progress}%` }} transition={{ duration: 1, delay: 0.3 + index * 0.1 }} className={`h-2 sm:h-3 rounded-full ${subject.progress >= 75 ? 'bg-green-500' : subject.progress >= 50 ? 'bg-yellow-500' : 'bg-blue-500'}`} />
                        </div>
                      </div>
                    </div>

                    {subject.chapters.length > 0 && (
                      <div className="border-t border-gray-200 pt-4">
                        <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-3">Chapters in Progress:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                          {subject.chapters.map((chapter) => (
                            <div key={chapter.id} className="p-2 sm:p-3 bg-gray-50 rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs sm:text-sm font-medium text-primary truncate pr-2">{chapter.name}</span>
                                <Badge variant="default" size="sm">{chapter.completedLessons} done</Badge>
                              </div>
                              <div className="bg-gray-200 rounded-full h-1.5">
                                <div className="h-1.5 rounded-full bg-blue-500" style={{ width: '100%' }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <Button variant="primary" size="sm" className="w-full sm:w-auto">Continue Learning →</Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-2">Ready to continue learning?</h3>
              <p className="text-sm sm:text-base text-gray-600">Pick up where you left off or explore new topics</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Button variant="outline" onClick={() => navigate('/subjects')} className="w-full sm:w-auto">Browse Subjects</Button>
              <Button variant="primary" onClick={() => navigate('/test')} className="w-full sm:w-auto">Test Your Knowledge</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ProgressPage;
