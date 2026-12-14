import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  HelpCircle,
  Layers,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../../../services/api';
import { btnSoft, cardCls, eyebrow, h2Cls, sectionLead } from './adminStyles';
import type { AdminSection } from '../types';

const statTones: Record<string, string> = {
  indigo: 'border-indigo-200 bg-indigo-50/70 text-indigo-800',
  emerald: 'border-emerald-200 bg-emerald-50/70 text-emerald-800',
  amber: 'border-amber-200 bg-amber-50/70 text-amber-900',
  sky: 'border-sky-200 bg-sky-50/70 text-sky-800',
  violet: 'border-violet-200 bg-violet-50/70 text-violet-800',
  rose: 'border-rose-200 bg-rose-50/70 text-rose-800',
};

export function AdminOverview({ onNavigate }: { onNavigate: (section: AdminSection) => void }) {
  const { data: stats, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: api.admin.getStats,
  });

  const cards = [
    {
      label: 'Total users',
      value: stats?.totalUsers,
      detail: `${stats?.totalStudents ?? 0} students · ${stats?.totalTeachers ?? 0} teachers · ${stats?.totalAdmins ?? 0} admin${(stats?.totalAdmins ?? 0) === 1 ? '' : 's'}`,
      icon: Users,
      tone: 'indigo',
      go: 'users' as AdminSection,
    },
    {
      label: 'Active today',
      value: stats?.activeToday,
      detail: 'Users active in the last 24 hours',
      icon: Activity,
      tone: 'emerald',
      go: null,
    },
    {
      label: 'Questions',
      value: stats?.totalQuestions,
      detail: `${stats?.unclassifiedQuestions ?? 0} unclassified`,
      icon: HelpCircle,
      tone: 'rose',
      go: 'questions' as AdminSection,
    },
    {
      label: 'Lessons',
      value: stats?.totalLessons,
      detail: `${stats?.totalTopics ?? 0} topics · ${stats?.totalUnits ?? 0} units`,
      icon: BookOpen,
      tone: 'amber',
      go: 'curriculum' as AdminSection,
    },
    {
      label: 'Tests taken',
      value: stats?.totalTests,
      detail: `${stats?.completedPracticeTests ?? 0} practice · ${stats?.teacherTests ?? 0} classroom`,
      icon: Layers,
      tone: 'sky',
      go: 'assessments' as AdminSection,
    },
    {
      label: 'Blocked accounts',
      value: stats?.blockedUsers,
      detail: 'Currently locked out',
      icon: ShieldCheck,
      tone: 'violet',
      go: 'users' as AdminSection,
    },
  ];

  const needsAttention = [
    {
      key: 'unclassified-questions',
      count: stats?.unclassifiedQuestions ?? 0,
      title: 'Questions without a topic',
      description: 'They cannot feed topic-scoped tests until they are classified.',
      action: () => onNavigate('questions'),
      cta: 'Classify questions',
    },
    {
      key: 'unclassified-lessons',
      count: stats?.unclassifiedLessons ?? 0,
      title: 'Lessons without a topic',
      description: 'Assign them to a curriculum topic so students can find them.',
      action: () => onNavigate('curriculum'),
      cta: 'Assign lessons',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={eyebrow}>Platform</p>
          <h1 className={h2Cls}>Overview</h1>
          <p className={sectionLead}>Live counts from the database, plus what needs attention.</p>
        </div>
        <button type="button" onClick={() => refetch()} disabled={isFetching} className={btnSoft}>
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Could not load platform stats: {(error as Error)?.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className={`${cardCls} p-5 ${card.go ? 'cursor-pointer transition-transform hover:-translate-y-0.5' : ''}`} onClick={card.go ? () => onNavigate(card.go!) : undefined}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{card.label}</p>
                <p className="mt-1 text-3xl font-black tabular-nums text-slate-900">
                  {isLoading ? <span className="inline-block h-8 w-16 animate-pulse rounded bg-slate-200" /> : (card.value ?? 0)}
                </p>
              </div>
              <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${statTones[card.tone]}`}>
                <card.icon size={18} />
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">{card.detail}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {needsAttention.map((item) => {
          const clear = item.count === 0;
          return (
            <div key={item.key} className={`${cardCls} flex items-start gap-4 p-5`}>
              <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${clear ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                {clear ? <ShieldCheck size={20} /> : <AlertTriangle size={20} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">
                  {clear ? `${item.title} - all clear` : `${item.count} ${item.title.toLowerCase()}`}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.description}</p>
                <button type="button" onClick={item.action} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">
                  {item.cta} <ArrowRight size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`${cardCls} p-5`}>
        <p className="text-sm font-bold text-slate-900">Quick actions</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('users')} className="rounded-lg border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-300 hover:bg-amber-50">
            Manage users
          </button>
          <button type="button" onClick={() => onNavigate('questions')} className="rounded-lg border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-300 hover:bg-amber-50">
            Review question bank
          </button>
          <button type="button" onClick={() => onNavigate('assessments')} className="rounded-lg border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-300 hover:bg-amber-50">
            Inspect assessments
          </button>
          <button type="button" onClick={() => onNavigate('curriculum')} className="rounded-lg border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-300 hover:bg-amber-50">
            Assign lessons
          </button>
        </div>
      </div>
    </div>
  );
}
