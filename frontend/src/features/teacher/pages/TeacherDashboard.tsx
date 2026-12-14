import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, ClipboardList, Copy, GraduationCap, Plus, School, Send, Users } from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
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

const STAT_TONES: Record<string, string> = {
  indigo: 'border-indigo-200 bg-indigo-50/70 text-indigo-800',
  amber: 'border-amber-200 bg-amber-50/70 text-amber-900',
  emerald: 'border-emerald-200 bg-emerald-50/70 text-emerald-800',
  sky: 'border-sky-200 bg-sky-50/70 text-sky-800',
};

const statusChip = (status: BackendTest['status']) =>
  status === 'ACTIVE'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : status === 'COMPLETED'
      ? 'border-slate-200 bg-slate-50 text-slate-600'
      : status === 'ARCHIVED'
        ? 'border-slate-200 bg-slate-100 text-slate-500'
        : 'border-amber-200 bg-amber-50 text-amber-900';

export const TeacherDashboard = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const toast = useToast();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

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
  const activeTests = tests.filter((t) => t.status === 'ACTIVE').length;
  const totalTests = tests.length;
  const totalSubmissions = tests.reduce((acc, t) => acc + (t._count?.submissions || 0), 0);
  const recentTests = [...tests].reverse().slice(0, 4);
  const firstName = user?.name?.split(' ')[0] || 'Teacher';

  const copyCode = async (code: string, label: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`${label} copied: ${code}`);
      setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      toast.error('Could not copy to the clipboard');
    }
  };

  // Activity derived from real tests and classes.
  const recentActivity = [
    ...tests.slice(0, 3).map((t) => ({
      id: `test-${t.id}`,
      kind: 'test' as const,
      action: `Created "${t.title}"`,
      details: `${t._count?.questions || 0} questions · ${t.duration} min`,
      time: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'Date unavailable',
    })),
    ...classes.slice(0, 2).map((c) => ({
      id: `class-${c.id}`,
      kind: 'class' as const,
      action: `Created class "${c.name}"`,
      details: `${c._count?.students || 0} students enrolled`,
      time: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'Date unavailable',
    })),
  ].slice(0, 5);

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <TeacherNav />
        <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-28 w-full animate-pulse rounded-3xl bg-slate-200/70" />
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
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

  const stats = [
    { label: 'Students', value: totalStudents, detail: 'Enrolled in your classes', Icon: Users, tone: 'indigo' },
    { label: 'Classes', value: classes.length, detail: 'Running right now', Icon: School, tone: 'amber' },
    { label: 'Tests created', value: totalTests, detail: `${activeTests} active`, Icon: ClipboardList, tone: 'emerald' },
    { label: 'Submissions', value: totalSubmissions, detail: 'Received across your tests', Icon: Send, tone: 'sky' },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
      <TeacherNav />
      <div className="flex-1 min-w-0 space-y-5 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFDF9] to-indigo-50/70 p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
                <GraduationCap size={14} /> Educator Workspace
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back, {firstName}
              </h1>
              <p className="mt-1 text-sm text-slate-600">Run your classes, build tests, and keep an eye on student performance.</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span className="rounded-full border border-[#E5DDD0] bg-white/80 px-2.5 py-1 text-slate-600">{classes.length} classes</span>
                <span className="rounded-full border border-[#E5DDD0] bg-white/80 px-2.5 py-1 text-slate-600">{totalStudents} students</span>
                <span className="rounded-full border border-[#E5DDD0] bg-white/80 px-2.5 py-1 text-slate-600">{totalTests} tests</span>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate('/teacher/classes')}>
                <School size={14} className="mr-1.5" /> My classes
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/teacher/create-test')}>
                <Plus size={14} className="mr-1.5" /> Create test
              </Button>
            </div>
          </div>
        </motion.section>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + index * 0.05 }}
              className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 shadow-2xs"
            >
              <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${STAT_TONES[stat.tone]}`}>
                <stat.Icon size={16} />
              </span>
              <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">{stat.value}</p>
              <p className="text-xs font-semibold text-slate-600">{stat.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{stat.detail}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Classes */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DA] px-4 py-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><School size={15} className="text-amber-700" /> Your classes</h2>
                <p className="mt-0.5 text-xs text-slate-500">Share a join code with your students.</p>
              </div>
              <button type="button" onClick={() => navigate('/teacher/classes')} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">
                Manage <ArrowRight size={12} />
              </button>
            </div>
            <div className="space-y-2 p-3">
              {classes.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E5DDD0] bg-[#FAF8F4] px-4 py-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">No classes yet</p>
                  <p className="mt-1 text-xs text-slate-500">Create a class to enrol students and assign tests.</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/teacher/classes')}>
                    <Plus size={13} className="mr-1.5" /> Create a class
                  </Button>
                </div>
              )}
              {classes.slice(0, 5).map((cls) => (
                <div key={cls.id} className="flex items-center gap-3 rounded-xl border border-[#E5DDD0] bg-white px-3 py-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800 ring-1 ring-amber-200/80">
                    <School size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{cls.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {cls.subject || 'General'} · {cls._count?.students || 0} students
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCode(cls.code, 'Join code')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-[#D8CEBE] bg-amber-50/50 px-2 py-1 font-mono text-xs font-bold text-slate-800 hover:border-amber-400"
                    aria-label={`Copy join code ${cls.code} for ${cls.name}`}
                  >
                    {copiedCode === cls.code ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    {cls.code}
                  </button>
                </div>
              ))}
              {classes.length > 5 && (
                <p className="px-1 pt-1 text-xs text-slate-500">+{classes.length - 5} more classes</p>
              )}
            </div>
          </motion.section>

          {/* Tests */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DA] px-4 py-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><ClipboardList size={15} className="text-indigo-700" /> Recent tests</h2>
                <p className="mt-0.5 text-xs text-slate-500">Codes students use to enter.</p>
              </div>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200/80">{recentTests.length} recent</span>
            </div>
            <div className="space-y-2 p-3">
              {recentTests.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E5DDD0] bg-[#FAF8F4] px-4 py-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">No tests yet</p>
                  <p className="mt-1 text-xs text-slate-500">Create your first test and share its code.</p>
                </div>
              )}
              {recentTests.map((test) => (
                <div key={test.id} className="rounded-xl border border-[#E5DDD0] bg-white p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{test.title}</p>
                      <p className="text-xs text-slate-500">
                        {test.subject || 'General'} · {test.duration} min · {test._count?.questions || 0} questions
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusChip(test.status)}`}>
                      {test.status.toLowerCase()}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Send size={11} /> {test._count?.submissions || 0} submissions
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(test.code, 'Test code')}
                      className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#D8CEBE] bg-amber-50/50 px-2 py-1 font-mono text-xs font-bold text-slate-800 hover:border-amber-400"
                      aria-label={`Copy test code ${test.code}`}
                    >
                      {copiedCode === test.code ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      {test.code}
                    </button>
                  </div>
                </div>
              ))}
              <Button variant="primary" className="w-full" onClick={() => navigate('/teacher/create-test')}>
                <Plus size={14} className="mr-1.5" /> Create new test
              </Button>
            </div>
          </motion.section>
        </div>

        {/* Activity */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-sm"
        >
          <div className="border-b border-[#EFE7DA] px-4 py-3">
            <h2 className="text-base font-bold text-slate-900">Recent activity</h2>
            <p className="mt-0.5 text-xs text-slate-500">Latest tests and classes you created.</p>
          </div>
          <ul className="divide-y divide-[#E5DDD0]/60">
            {recentActivity.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-slate-500">No activity yet. Create a test or a class to get started.</li>
            )}
            {recentActivity.map((activity) => (
              <li key={activity.id} className="flex items-start gap-3 px-4 py-3">
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${activity.kind === 'test' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-800'}`}>
                  {activity.kind === 'test' ? <ClipboardList size={14} /> : <School size={14} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{activity.action}</p>
                  <p className="text-xs text-slate-500">{activity.details}</p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">{activity.time}</span>
              </li>
            ))}
          </ul>
        </motion.section>
      </div>
    </div>
  );
};

export default TeacherDashboard;
