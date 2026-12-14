import { AppIcon } from '../../../shared/ui/AppIcon';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { StatCard } from '../../../shared/ui/StatCard';
import { Badge } from '../../../shared/ui/Badge';
import { useAuthStore } from '../../auth/store/authStore';
import { useToast } from '../../../shared/hooks/useToast';
import { TeacherNav } from '../components/TeacherNav';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';

interface BackendClass {
  id: string;
  name: string;
  subject: string;
  code: string;
  createdAt?: string;
  _count?: { students: number };
}

interface BackendTest {
  id: string;
  title: string;
  code: string;
  subject?: string;
  duration: number;
  totalMarks: number;
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  isScheduled: boolean;
  startDate?: string;
  endDate?: string;
  createdAt?: string;
  _count?: { questions: number; submissions: number };
}

export const TeacherDashboard = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const toast = useToast();

  const { data: classes = [], isLoading: classesLoading } = useQuery({
    queryKey: ['teacher-classes'],
    queryFn: () => api.teacher.getClasses() as Promise<BackendClass[]>,
  });

  const { data: tests = [], isLoading: testsLoading } = useQuery({
    queryKey: ['teacher-tests'],
    queryFn: () => api.teacher.getTests() as Promise<BackendTest[]>,
  });

  const isLoading = classesLoading || testsLoading;

  const totalStudents = classes.reduce((acc, cls) => acc + (cls._count?.students || 0), 0);
  const activeTests = tests.filter(t => t.status === 'ACTIVE').length;
  const totalTests = tests.length;
  const recentTests = [...tests].reverse().slice(0, 5);

  const copyTestCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Test code copied to clipboard!');
  };

  // Derive recent activity from real tests and classes data
  type ActivityItem = { id: string; action: string; type: string; time: string; details: string };
  const recentActivity: ActivityItem[] = [
    ...tests.slice(0, 3).map(t => ({
      id: `test-${t.id}`,
      action: `Created "${t.title}"`,
      type: 'test_created',
      time: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'Date unavailable',
      details: `${t._count?.questions || 0} questions, ${t.duration} min`,
    })),
    ...classes.slice(0, 2).map(c => ({
      id: `class-${c.id}`,
      action: `Created class "${c.name}"`,
      type: 'class_created',
      time: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'Date unavailable',
      details: `${c._count?.students || 0} students enrolled`,
    })),
  ].slice(0, 5);

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'test_created': return '✅';
      case 'test_updated': return '✏️';
      case 'class_created': return '📚';
      case 'grading': return '📝';
      case 'shared': return '📤';
      default: return '📌';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'test_created': return 'bg-green-50 border-green-200';
      case 'test_updated': return 'bg-blue-50 border-blue-200';
      case 'class_created': return 'bg-purple-50 border-purple-200';
      case 'grading': return 'bg-yellow-50 border-yellow-200';
      case 'shared': return 'bg-orange-50 border-orange-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <TeacherNav />
        <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-64 bg-gray-200 rounded animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
      <TeacherNav />
      <div className="flex-1 min-w-0 space-y-5 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Teacher Workspace</p>
              <h1 className="mt-0.5 text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-2">
                <AppIcon glyph="👨‍🏫" /> Teacher Dashboard
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">Welcome back, {user?.name}!</p>
            </div>
            <div className="flex gap-2 sm:gap-3">
              <Button variant="outline" size="sm" onClick={() => navigate('/teacher/test-results')}>Test Results</Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/teacher/create-test')}>+ Create Test</Button>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <StatCard title="Total Students" value={totalStudents} icon="👥" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <StatCard title="Active Tests" value={activeTests} icon="🧪" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <StatCard title="Total Tests Created" value={totalTests} icon="📝" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <StatCard title="Avg Student Score" value="N/A" icon="📊" />
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {recentTests.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
              <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
                <div className="flex items-center justify-between mb-4 border-b border-[#EFE7DA] pb-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="🧪" /> Your Created Tests</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Share these codes with your students</p>
                  </div>
                  <Badge variant="success">{recentTests.length} Recent</Badge>
                </div>
                <div className="space-y-3">
                  {recentTests.map((test) => (
                    <div key={test.id} className="p-3.5 bg-white rounded-xl border border-[#E5DDD0] hover:border-amber-300 hover:shadow-xs transition-all">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-900 truncate">{test.title}</p>
                          <p className="text-xs text-slate-500">{test.subject || 'General'}</p>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <Badge variant="primary">{test._count?.questions || 0} Qs</Badge>
                          {test.status === 'ACTIVE' && <Badge variant="success">Active</Badge>}
                          {test.isScheduled && test.status !== 'ACTIVE' && <Badge variant="warning">Scheduled</Badge>}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-600 mt-2">
                        <span className="inline-flex items-center gap-1"><AppIcon glyph="⏱️" /> {test.duration} min</span>
                        <span className="inline-flex items-center gap-1"><AppIcon glyph="📊" /> {test.totalMarks} marks</span>
                        <span className="inline-flex items-center gap-1"><AppIcon glyph="👥" /> {test._count?.submissions || 0} submissions</span>
                      </div>
                      <div className="mt-3 px-3 py-2 bg-amber-50/50 rounded-lg border border-dashed border-[#D8CEBE] flex items-center justify-between">
                        <div>
                          <p className="text-[11px] text-slate-500">Test Code</p>
                          <p className="font-mono text-sm font-bold text-slate-900">{test.code}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => copyTestCode(test.code)}><AppIcon glyph="📋" /> Copy</Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="primary" className="w-full mt-4" onClick={() => navigate('/teacher/create-test')}>+ Create New Test</Button>
              </Card>
            </motion.div>
          )}

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
              <div className="flex items-center justify-between mb-4 border-b border-[#EFE7DA] pb-3">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="📋" /> Recent Activity</h2>
              </div>
              <div className="space-y-3">
                {recentActivity.length > 0 ? recentActivity.map((activity) => (
                  <div key={activity.id} className={`flex items-start gap-3 p-3 sm:p-4 rounded-lg border transition-smooth hover:shadow-md ${getActivityColor(activity.type)}`}>
                    <span className="text-2xl flex-shrink-0"><AppIcon glyph={getActivityIcon(activity.type)} /></span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm sm:text-base font-medium text-primary">{activity.action}</p>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">{activity.details}</p>
                      <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8">
                    <p className="text-3xl mb-2">{<AppIcon glyph="📋" />}</p>
                    <p className="text-sm text-gray-500">No activity yet. Create a test or class to get started.</p>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
