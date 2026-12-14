import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { AvatarImage } from '../../../shared/ui/AvatarImage';
import { Badge } from '../../../shared/ui/Badge';

type TeacherTab = 'classes' | 'tests';

interface TeacherClassSummary {
  id: string;
  name: string;
  subject: string;
  code: string;
  _count?: { students: number; teacherTests?: number };
}

interface TeacherTestSummary {
  id: string;
  title: string;
  code: string;
  subject?: string;
  duration: number;
  totalMarks: number;
  status: string;
  createdAt?: string;
  _count?: { questions: number; submissions: number };
}

export const TeacherProfilePage = () => {

  const [contentTab, setContentTab] = useState<TeacherTab>('classes');

  const { data: profile, isLoading } = useQuery({
    queryKey: [QUERY_KEYS.PROFILE],
    queryFn: api.profile.get,
  });

  const { data: classes = [], isLoading: classesLoading } = useQuery({
    queryKey: ['teacher-classes'],
    queryFn: () => api.teacher.getClasses() as Promise<TeacherClassSummary[]>,
  });

  const { data: tests = [], isLoading: testsLoading } = useQuery({
    queryKey: ['teacher-tests'],
    queryFn: () => api.teacher.getTests() as Promise<TeacherTestSummary[]>,
  });


  if (isLoading) {
    return (
      <div
        className="min-h-screen bg-[#f5f0e8] flex items-center justify-center"
        style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}
      >
        <div className="max-w-6xl w-full mx-auto px-4 py-8 space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-[#F8F1E5]/75 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#f5f0e8] flex items-center justify-center">
        <div className="text-center">
          <p className="font-mono text-gray-500 mb-3">could not load profile</p>
          <button
            onClick={() => window.location.reload()}
            className="font-mono text-xs text-amber-500 hover:underline"
          >
            retry →
          </button>
        </div>
      </div>
    );
  }

  const joinedStr = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '';
  const totalStudents = classes.reduce((sum, cls) => sum + (cls._count?.students || 0), 0);
  const totalSubmissions = tests.reduce((sum, t) => sum + (t._count?.submissions || 0), 0);
  const activeTests = tests.filter((t) => t.status === 'ACTIVE').length;

  const contentTabs: { id: TeacherTab; label: string }[] = [
    { id: 'classes', label: `My classes (${classes.length})` },
    { id: 'tests', label: `Created tests (${tests.length})` },
  ];

  return (
    <div
      className="min-h-screen bg-[#f5f0e8]"
      style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}
    >
      <div className="max-w-6xl mx-auto px-3 py-5 sm:px-5 sm:py-8 lg:px-7 space-y-4 sm:space-y-5">

        {/* ── HEADER CARD (matches Student Profile aesthetic) ── */}
        <div className="rounded-xl border border-[#E8DFCF] bg-[#FFFEFA] p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            {/* Avatar (display only — change it in Settings) */}
            <div className="h-24 w-24 flex-shrink-0 self-start sm:h-28 sm:w-28 lg:h-32 lg:w-32">
              <div className="h-full w-full rounded-full bg-[#1a1a1a] flex items-center justify-center font-mono font-bold text-3xl text-amber-400 ring-4 ring-amber-100 sm:text-4xl">
                <AvatarImage
                  src={profile.profilePictureUrl}
                  className="h-full w-full rounded-full object-cover"
                  fallbackSize={64}
                  fallbackClassName="!text-amber-400"
                />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-1">
                {profile.name}
              </h1>
              <p className="font-mono text-sm sm:text-base text-gray-500 mb-3 break-all">
                {profile.email}
              </p>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex min-h-9 items-center gap-1 bg-[#1a1a1a] text-amber-400 font-mono text-sm px-3 py-1 rounded">
                  <AppIcon glyph="★" /> teacher
                </span>
                {profile.college && (
                  <span className="inline-flex min-h-9 items-center font-mono text-sm text-gray-600 border border-gray-200 px-3 py-1 rounded">
                    {profile.college}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500">Member since {joinedStr}</p>
              {profile.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sm text-blue-600 hover:underline mt-2 inline-flex min-h-10 items-center"
                >
                  View LinkedIn profile <AppIcon glyph="↗" />
                </a>
              )}
            </div>

            {/* All editing lives in Settings — this page is display + teaching record */}
            <div className="flex w-full gap-2 sm:ml-auto sm:w-auto sm:flex-shrink-0">
              <Link
                to="/settings"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 font-mono text-sm border border-gray-300 text-gray-700 hover:border-gray-500 hover:text-gray-900 px-4 py-2 rounded-lg transition-colors sm:flex-none"
              >
                <Settings size={15} /> Account settings
              </Link>
            </div>
          </div>

        </div>

        {/* ── TEACHING OVERVIEW SECTION ── */}
        <section className="rounded-xl border border-[#E8DFCF] bg-[#FFFEFA] p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Teaching overview</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                Summary of your active classrooms, enrolled students, and assessments created.
              </p>
            </div>
            <div className="flex shrink-0 gap-4 rounded-lg bg-amber-50/80 px-4 py-2.5 text-sm">
              <div>
                <span className="block text-xs text-slate-500">Active tests</span>
                <strong className="text-slate-900">{activeTests}</strong>
              </div>
              <div className="border-l border-amber-200 pl-4">
                <span className="block text-xs text-slate-500">Submissions</span>
                <strong className="text-slate-900">{totalSubmissions}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#E8DFCF] bg-white p-3.5">
              <p className="font-mono text-xs text-gray-500">Classes</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{classes.length}</p>
            </div>
            <div className="rounded-lg border border-[#E8DFCF] bg-white p-3.5">
              <p className="font-mono text-xs text-gray-500">Students</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{totalStudents}</p>
            </div>
            <div className="rounded-lg border border-[#E8DFCF] bg-white p-3.5">
              <p className="font-mono text-xs text-gray-500">Tests created</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{tests.length}</p>
            </div>
            <div className="rounded-lg border border-[#E8DFCF] bg-white p-3.5">
              <p className="font-mono text-xs text-gray-500">Total submissions</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{totalSubmissions}</p>
            </div>
          </div>
        </section>

        {/* ── TABS (Classes / Created Tests) ── */}
        <section className="rounded-xl border border-[#E8DFCF] bg-[#FFFEFA] p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DFCF] pb-3 mb-4">
            <div className="flex gap-2">
              {contentTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setContentTab(tab.id)}
                  className={`min-h-10 rounded-lg px-4 py-1.5 font-mono text-sm transition-colors ${
                    contentTab === tab.id
                      ? 'bg-[#1a1a1a] text-amber-400 font-semibold'
                      : 'text-gray-600 hover:bg-amber-50 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <Link
              to={contentTab === 'classes' ? '/teacher/classes' : '/teacher/create-test'}
              className="font-mono text-xs text-amber-700 hover:underline"
            >
              {contentTab === 'classes' ? 'Manage classes →' : 'Create new test →'}
            </Link>
          </div>

          {contentTab === 'classes' ? (
            classesLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-16 animate-pulse rounded-lg bg-[#F8F1E5]/75" />
                ))}
              </div>
            ) : classes.length === 0 ? (
              <p className="py-8 text-center font-mono text-sm text-gray-500">
                No classes created yet.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {classes.map((cls) => (
                  <Link
                    key={cls.id}
                    to={`/teacher/classes/${cls.id}`}
                    className="flex items-center justify-between rounded-lg border border-[#E8DFCF] bg-white p-4 transition-colors hover:border-amber-400"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">{cls.name}</p>
                      <p className="mt-0.5 truncate font-mono text-xs text-gray-500">
                        {cls.subject} · {cls.code}
                      </p>
                    </div>
                    <Badge variant="primary">{cls._count?.students || 0} students</Badge>
                  </Link>
                ))}
              </div>
            )
          ) : testsLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-[#F8F1E5]/75" />
              ))}
            </div>
          ) : tests.length === 0 ? (
            <p className="py-8 text-center font-mono text-sm text-gray-500">
              No tests created yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {tests.map((t) => (
                <Link
                  key={t.id}
                  to="/teacher/test-results"
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#E8DFCF] bg-white p-4 transition-colors hover:border-amber-400"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">{t.title}</p>
                    <p className="mt-0.5 font-mono text-xs text-gray-500">
                      {t._count?.questions || 0} Qs · {t.duration} min · {t.totalMarks} marks
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={t.status === 'ACTIVE' ? 'success' : 'secondary'}>
                      {t.status}
                    </Badge>
                    <span className="font-mono text-xs text-gray-600">
                      {t._count?.submissions || 0} subs
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default TeacherProfilePage;
