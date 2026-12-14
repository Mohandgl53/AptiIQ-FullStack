import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ClipboardList, Clock3, Filter, GraduationCap, ShieldAlert, Users } from 'lucide-react';
import { api } from '../../../services/api';
import { cardCls, eyebrow, h2Cls, inputCls, sectionLead } from './adminStyles';

type AdminTest = Awaited<ReturnType<typeof api.admin.getTests>>[number];

const statusTone = (status: string) =>
  status === 'COMPLETED'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : status === 'AUTO_SUBMITTED'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : 'border-amber-200 bg-amber-50 text-amber-900';

const statusLabel = (status: string) =>
  status === 'COMPLETED' ? 'Completed' : status === 'AUTO_SUBMITTED' ? 'Auto-submitted' : 'In progress';

const scopeLabel: Record<string, string> = {
  TOPIC: 'Topic',
  TOPICS: 'Topics',
  UNIT: 'Unit',
  DOMAIN: 'Domain',
  LEGACY_CHAPTER: 'Chapter',
  ALL: 'Full bank',
};

const formatDuration = (seconds?: number | null) => {
  if (!seconds) return '-';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
};

export function AdminAssessments() {
  const [status, setStatus] = useState('');
  const [flagged, setFlagged] = useState(false);

  const { data: stats } = useQuery({ queryKey: ['admin-stats'], queryFn: api.admin.getStats });
  const { data: tests = [], isLoading, isError, error } = useQuery({
    queryKey: ['admin-tests', status, flagged],
    queryFn: () => api.admin.getTests({ status: status || undefined, flagged }),
  });

  const summaryChips = [
    { label: 'In progress now', value: stats?.testsInProgress ?? 0, Icon: Clock3, tone: 'text-amber-800' },
    { label: 'Auto-submitted', value: stats?.autoSubmittedTests ?? 0, Icon: AlertTriangle, tone: 'text-rose-800' },
    { label: 'Violations recorded', value: stats?.totalViolations ?? 0, Icon: ShieldAlert, tone: 'text-rose-800' },
    { label: 'Teacher classes', value: stats?.totalClasses ?? 0, Icon: GraduationCap, tone: 'text-sky-800' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className={eyebrow}>Integrity</p>
        <h1 className={h2Cls}>Assessments</h1>
        <p className={sectionLead}>Every practice and classroom test, with violations and auto-submissions visible.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {summaryChips.map((chip) => (
          <div key={chip.label} className={`${cardCls} flex items-center gap-3 p-4`}>
            <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAF8F4] ${chip.tone}`}>
              <chip.Icon size={16} />
            </span>
            <div>
              <p className="text-xl font-black tabular-nums text-slate-900">{chip.value}</p>
              <p className="text-[11px] font-medium text-slate-500">{chip.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className={`${cardCls} flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
          <Filter size={13} /> Filter
        </span>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className={`${inputCls} sm:w-52`} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="AUTO_SUBMITTED">Auto-submitted</option>
        </select>
        <label className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5DDD0] bg-white px-3 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={flagged} onChange={(event) => setFlagged(event.target.checked)} />
          Flagged only (violations or auto-submitted)
        </label>
      </div>

      {isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Could not load tests: {(error as Error)?.message}
        </div>
      )}

      <div className={`${cardCls} overflow-hidden`}>
        <div className="flex items-center justify-between border-b border-[#E5DDD0]/70 px-4 py-3">
          <p className="text-sm font-bold text-slate-900">{isLoading ? 'Loading tests…' : `${tests.length} test${tests.length === 1 ? '' : 's'}`}</p>
          <span className="text-xs text-slate-500">Most recent first · up to 200</span>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {[...Array(6)].map((_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}
          </div>
        ) : tests.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <ClipboardList size={30} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No tests match this filter</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5DDD0]/60">
            {tests.map((test: AdminTest) => {
              const score = test.score === null || test.score === undefined ? null : Math.max(0, Math.min(100, Math.round(Number(test.score))));
              return (
                <li key={test.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate text-sm font-semibold text-slate-900">
                      {test.user.name}
                      <span className="truncate text-xs font-normal text-slate-500">{test.user.email}</span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{test.scopeNameSnapshot || test.testType}</span>
                      {test.scopeType && <span>· {scopeLabel[test.scopeType] || test.scopeType}</span>}
                      <span>· started {new Date(test.startedAt).toLocaleString()}</span>
                      {test.completedAt && <span>· {formatDuration(test.durationSeconds)}</span>}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {score !== null && (
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        score >= 70 ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : score >= 40 ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-rose-200 bg-rose-50 text-rose-800'
                      }`}>
                        {score}%
                      </span>
                    )}
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {test.correctAnswers ?? 0}/{test.totalQuestions}
                    </span>
                    {test.violationCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                        <ShieldAlert size={11} /> {test.violationCount}
                      </span>
                    )}
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${statusTone(test.status)}`}>
                      {statusLabel(test.status)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="flex items-center gap-1.5 pb-2 text-xs text-slate-400">
        <Users size={12} /> Classroom tests and their submissions are managed by teachers; this view is read-only oversight.
      </p>
    </div>
  );
}
