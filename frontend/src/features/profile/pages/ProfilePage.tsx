import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { useState, useRef } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { AvatarImage } from '../../../shared/ui/AvatarImage';
import { Settings } from 'lucide-react';
import type { ProfileActivityDay } from '../../../shared/types';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

type ContentTab = 'test history' | 'lessons' | 'achievements';

// ── Heatmap ──────────────────────────────────────────────────────────────────
function Heatmap({ year, activities, isLoading, isError, onRetry }: { year: number; activities: ProfileActivityDay[]; isLoading: boolean; isError: boolean; onRetry: () => void }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<{ day: ProfileActivityDay; left: number; top: number; above: boolean } | null>(null);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = year === new Date().getUTCFullYear() ? today : new Date(Date.UTC(year, 11, 31));
  const gridStart = new Date(yearStart);
  gridStart.setUTCDate(gridStart.getUTCDate() - gridStart.getUTCDay());
  const dayCount = Math.floor((yearEnd.getTime() - gridStart.getTime()) / 86400000) + 1;
  const weekCount = Math.ceil(dayCount / 7);
  const activityByDate = new Map(activities.map((day) => [day.date, day]));
  const weeks = Array.from({ length: weekCount }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, dayIndex) => {
      const date = new Date(gridStart);
      date.setUTCDate(gridStart.getUTCDate() + weekIndex * 7 + dayIndex);
      const key = date.toISOString().slice(0, 10);
      if (date < yearStart || date > yearEnd) return null;
      return { ...activityByDate.get(key), date: key, count: activityByDate.get(key)?.count ?? 0 };
    }),
  );
  const activeDays = activities.length;
  const totalActivities = activities.reduce((total, day) => total + day.count, 0);
  const totalLessons = activities.reduce((total, day) => total + day.lessons, 0);
  const totalTests = activities.reduce((total, day) => total + day.tests, 0);
  const colors = ['#e7e5e4', '#c8e6c9', '#81c784', '#43a047', '#1b5e20'];
  const colorFor = (count: number) => colors[count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4];

  const getDayMessage = (day: ProfileActivityDay) => {
    const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${day.date}T00:00:00Z`));
    const lessonPhrase = day.lessons === 0 ? 'no lessons' : day.lessons === 1 ? 'One lesson' : `${day.lessons} lessons`;
    const testPhrase = day.tests === 0 ? 'no tests' : day.tests === 1 ? (day.lessons === 0 ? 'One test' : 'one test') : `${day.tests} tests`;
    if (day.lessons === 0 && day.tests === 0) return `No lessons or tests completed on ${date}.`;
    if (day.lessons === 0) return `${testPhrase} completed and no lessons completed on ${date}.`;
    if (day.tests === 0) return `${lessonPhrase} completed and no tests completed on ${date}.`;
    return `${lessonPhrase} and ${testPhrase} completed on ${date}.`;
  };

  const countLabel = (count: number, singular: string, plural: string) => `${count} ${count === 1 ? singular : plural}`;

  const showTooltip = (button: HTMLButtonElement, day: ProfileActivityDay) => {
    const rect = button.getBoundingClientRect();
    const tooltipWidth = Math.min(288, window.innerWidth - 24);
    const left = Math.max(tooltipWidth / 2 + 12, Math.min(rect.left + rect.width / 2, window.innerWidth - tooltipWidth / 2 - 12));
    const above = rect.top > 96;
    setTooltip({ day, left, top: above ? rect.top - 8 : rect.bottom + 8, above });
  };

  const handleGridKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const offset = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' ? -7 : event.key === 'ArrowRight' ? 7 : 0;
    if (offset === 0) return;
    const nextCell = gridRef.current?.querySelector<HTMLButtonElement>(`[data-heatmap-index="${index + offset}"]`);
    if (nextCell) {
      event.preventDefault();
      nextCell.focus();
    }
  };

  return (
    <div>
        <p className="mb-4 text-sm text-gray-600" aria-live="polite">
        {isLoading ? `Loading your ${year} activity…` : isError ? `Your ${year} activity could not be loaded.` : totalActivities === 0
          ? `No lessons or tests were completed in ${year}.`
          : `${countLabel(totalActivities, 'learning activity', 'learning activities')}: ${countLabel(totalLessons, 'lesson', 'lessons')} and ${countLabel(totalTests, 'test', 'tests')} completed across ${countLabel(activeDays, 'active day', 'active days')} in ${year}.`}
        {isError && <button type="button" onClick={onRetry} className="ml-2 font-semibold text-amber-700 hover:underline">Try again</button>}
      </p>
      <div className="flex gap-2 sm:gap-3" role="group" aria-label={`Daily completed lesson and test activity in ${year}`}>
        <div className="grid shrink-0 grid-rows-[16px_repeat(7,14px)] gap-[3px] text-[10px] text-gray-500" aria-hidden="true">
          <span />{['', 'Mon', '', 'Wed', '', 'Fri', ''].map((day, index) => <span key={index} className="flex h-[14px] items-center">{day}</span>)}
        </div>
        <div className="min-w-0 overflow-x-auto pb-2">
          <div ref={gridRef} className="flex min-w-max gap-[3px]" role="group" aria-label={`Select a day in ${year} to see activity details`}>
            {weeks.map((week, weekIndex) => {
              const month = week.map((day) => day && new Date(`${day.date}T00:00:00Z`)).find((date) => date?.getUTCDate() === 1);
              return (
                <div key={weekIndex} className={`relative grid w-[14px] shrink-0 grid-rows-[16px_repeat(7,14px)] gap-[3px] ${month && weekIndex > 0 ? 'ml-[6px]' : ''}`}>
                  {month && <span className="pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap text-[10px] leading-4 text-gray-500">{month.toLocaleString('en', { month: 'short', timeZone: 'UTC' })}</span>}
                  <span aria-hidden="true" className="h-4 w-[14px]" />
                  {week.map((day, dayIndex) => {
                    if (!day) return <span key={dayIndex} className="h-[14px] w-[14px]" />;
                    const index = weekIndex * 7 + dayIndex;
                    return (
                      <button key={dayIndex} type="button" data-heatmap-index={index} tabIndex={day.date === `${year}-01-01` ? 0 : -1}
                        aria-label={getDayMessage(day)}
                        onMouseEnter={(event) => showTooltip(event.currentTarget, day)}
                        onMouseLeave={() => setTooltip(null)}
                        onFocus={(event) => showTooltip(event.currentTarget, day)}
                        onBlur={() => setTooltip(null)}
                        onKeyDown={(event) => handleGridKeyDown(event, index)}
                        className="h-[14px] w-[14px] rounded-[3px] ring-1 ring-black/5 transition-transform hover:z-10 hover:scale-125 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
                        style={{ backgroundColor: colorFor(day.count) }} />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-gray-500" aria-label="Activity intensity legend">
        <span>Less</span>
        {colors.map((color, index) => <span key={index} className="h-[14px] w-[14px] rounded-[3px] ring-1 ring-black/5" style={{ backgroundColor: color }} />)}
        <span>More</span>
      </div>
      {tooltip && <div role="tooltip" className="pointer-events-none fixed z-[100] w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#E8DABF] bg-[#FFFDF6] p-3 text-sm text-slate-800 shadow-lg shadow-slate-900/15" style={{ left: tooltip.left, top: tooltip.top, transform: `translate(-50%, ${tooltip.above ? '-100%' : '0'})` }}>
        <p className="mb-2 border-b border-slate-100 pb-2 font-semibold text-slate-900">{new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${tooltip.day.date}T00:00:00Z`))}</p>
        <dl className="space-y-1.5">
          <div className="flex items-center justify-between gap-3"><dt className="text-slate-600">Lessons completed</dt><dd className="font-semibold tabular-nums">{tooltip.day.lessons}</dd></div>
          <div className="flex items-center justify-between gap-3"><dt className="text-slate-600">Tests completed</dt><dd className="font-semibold tabular-nums">{tooltip.day.tests}</dd></div>
        </dl>
      </div>}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
const ProfilePage = () => {
  const navigate = useNavigate();
  const [contentTab, setContentTab] = useState<ContentTab>('test history');
  const [activityYear, setActivityYear] = useState(() => new Date().getUTCFullYear());

  const { data: profile, isLoading } = useQuery({ queryKey: [QUERY_KEYS.PROFILE], queryFn: api.profile.get });
  const { data: testHistory = [], isLoading: testHistoryLoading, isError: testHistoryError, refetch: retryTestHistory } = useQuery({ queryKey: ['profile-test-history'], queryFn: () => api.profile.getTestHistory(20) });
  const { data: lessonHistory = [], isLoading: lessonHistoryLoading, isError: lessonHistoryError, refetch: retryLessonHistory } = useQuery({ queryKey: ['profile-lesson-history'], queryFn: () => api.profile.getLessonHistory(20) });
  const { data: activityData, isLoading: activityLoading, isError: activityError, refetch: retryActivity } = useQuery({
    queryKey: ['profile-activity', activityYear],
    queryFn: () => api.profile.getActivity(activityYear),
  });

  if (isLoading) return (
    <div className="min-h-screen bg-[#f5f0e8] flex items-center justify-center" style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}>
      <div className="max-w-6xl w-full mx-auto px-4 py-8 space-y-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-32 rounded-xl bg-[#F8F1E5]/75 animate-pulse" />)}
      </div>
    </div>
  );

  if (!profile) return (
    <div className="min-h-screen bg-[#f5f0e8] flex items-center justify-center">
      <div className="text-center">
        <p className="font-mono text-gray-500 mb-3">could not load profile</p>
        <button onClick={() => window.location.reload()} className="font-mono text-xs text-amber-500 hover:underline">retry →</button>
      </div>
    </div>
  );

  const role = profile?.role?.toLowerCase() || 'student';
  if (role === 'teacher') {
    return <Navigate to="/teacher/profile" replace />;
  }
  const joinedStr = profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '';
  const currentYear = new Date().getUTCFullYear();
  const accountYear = profile?.createdAt ? new Date(profile.createdAt).getUTCFullYear() : currentYear;
  const firstActivityYear = Math.min(accountYear, currentYear);
  const activityYears = Array.from({ length: Math.max(1, currentYear - firstActivityYear + 1) }, (_, index) => currentYear - index);
  const contentTabs: { id: ContentTab; label: string }[] = [
    { id: 'test history', label: 'Test history' },
    { id: 'lessons', label: 'Completed lessons' },
    { id: 'achievements', label: 'Achievements' },
  ];

  return (
    <div className="min-h-screen bg-[#f5f0e8]" style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}>
      <div className="max-w-6xl mx-auto px-3 py-5 sm:px-5 sm:py-8 lg:px-7 space-y-4 sm:space-y-5">

        {/* ── HEADER CARD ── */}
        <div className="rounded-xl border border-[#E8DFCF] bg-[#FFFEFA] p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            {/* Avatar (display only — change it in Settings) */}
            <div className="h-24 w-24 flex-shrink-0 self-start sm:h-28 sm:w-28 lg:h-32 lg:w-32">
              <div className="h-full w-full rounded-full bg-[#1a1a1a] flex items-center justify-center font-mono font-bold text-3xl text-amber-400 ring-4 ring-amber-100 sm:text-4xl">
                <AvatarImage src={profile?.profilePictureUrl} className="h-full w-full rounded-full object-cover" fallbackSize={64} fallbackClassName="!text-amber-400" />
              </div>
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-1">{profile?.name}</h1>
              <p className="font-mono text-sm sm:text-base text-gray-500 mb-3 break-all">{profile?.email}</p>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex min-h-9 items-center gap-1 bg-[#1a1a1a] text-amber-400 font-mono text-sm px-3 py-1 rounded">
                  {<AppIcon glyph="★" />} {role}
                </span>
                {profile?.college && (
                  <span className="inline-flex min-h-9 items-center font-mono text-sm text-gray-600 border border-gray-200 px-3 py-1 rounded">{profile.college}</span>
                )}
              </div>
              <p className="text-sm text-gray-500">Member since {joinedStr}</p>
              {profile?.linkedinUrl && (
                <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer"
                  className="font-mono text-sm text-blue-600 hover:underline mt-2 inline-flex min-h-10 items-center">
                  View LinkedIn profile <AppIcon glyph="↗" />
                </a>
              )}
            </div>
            {/* All editing lives in Settings — this page is display + learning record */}
            <div className="flex w-full gap-2 sm:ml-auto sm:w-auto sm:flex-shrink-0">
              <Link to="/settings" className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 font-mono text-sm border border-gray-300 text-gray-700 hover:border-gray-500 hover:text-gray-900 px-4 py-2 rounded-lg transition-colors sm:flex-none">
                <Settings size={15} /> Account settings
              </Link>
            </div>
          </div>

        </div>

        {/* Personal learning activity is the main focus of this page. */}
        <section className="rounded-xl border border-[#E8DFCF] bg-[#FFFEFA] p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Learning activity</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Each square represents one day. More completed lessons or tests make a square darker.</p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <div className="flex gap-4 rounded-lg bg-amber-50/80 px-4 py-2.5 text-sm">
                <div><span className="block text-xs text-slate-500">Current streak</span><strong className="text-slate-900">{profile.currentStreak} {profile.currentStreak === 1 ? 'day' : 'days'}</strong></div>
                <div className="border-l border-amber-200 pl-4"><span className="block text-xs text-slate-500">Personal best</span><strong className="text-slate-900">{profile.longestStreak} {profile.longestStreak === 1 ? 'day' : 'days'}</strong></div>
              </div>
              <label className="flex min-h-10 items-center gap-2 self-start text-sm font-medium text-slate-600 sm:self-end">
                Year
                <select aria-label="Activity year" value={activityYear} onChange={(event) => setActivityYear(Number(event.target.value))}
                  className="min-h-10 rounded-lg border border-[#E8DFCF] bg-[#FFFEFC] px-3 text-sm font-semibold text-slate-800 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500">
                  {activityYears.map((year) => <option key={year} value={year}>{year}</option>)}
                </select>
              </label>
            </div>
          </div>
          <Heatmap key={activityYear} year={activityYear} activities={activityData?.activities ?? []} isLoading={activityLoading} isError={activityError} onRetry={() => { void retryActivity(); }} />
        </section>

        {/* Personal records: test history, completed lessons and earned badges. */}
        <div className="overflow-hidden rounded-xl border border-[#E8DFCF] bg-[#FFFEFA] shadow-sm">
              {/* Tab bar */}
              <div className="flex overflow-x-auto border-b border-gray-100">
                {contentTabs.map(({ id, label }) => (
                  <button key={id} onClick={() => setContentTab(id)}
                    className={`min-h-[48px] shrink-0 px-4 py-3 text-sm transition-colors ${contentTab === id ? 'text-slate-900 font-semibold border-b-2 border-amber-700' : 'text-slate-500 hover:text-slate-800'}`}>
                    {label}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div className="p-5 min-h-[200px]">
                {contentTab === 'test history' && (
                  testHistoryLoading ? (
                    <p className="py-12 text-center text-sm text-gray-500">Loading your test history…</p>
                  ) : testHistoryError ? (
                    <p className="py-12 text-center text-sm text-gray-600">Test history could not be loaded. <button type="button" onClick={() => { void retryTestHistory(); }} className="font-semibold text-amber-700 hover:underline">Try again</button></p>
                  ) : testHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="font-mono text-sm text-gray-500">No completed tests yet.</p>
                      <button onClick={() => navigate('/test')} className="font-mono text-sm font-semibold text-amber-700 hover:underline">Choose a test →</button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {testHistory.map((t) => {
                        const pct = Math.round(t.score);
                        const content = (
                          <>
                            <div className={`w-10 h-10 rounded flex items-center justify-center font-mono text-xs font-bold flex-shrink-0 ${pct >= 75 ? 'bg-emerald-50 text-emerald-700' : pct >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'}`}>
                              {pct}%
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-mono text-sm text-gray-800">{t.isClassTest ? 'Class test' : `${t.testType.toLowerCase()} test`}{t.scopeName ? ` · ${t.scopeName}` : t.chapter ? ` · ${t.chapter}` : t.subject ? ` · ${t.subject}` : ''}</p>
                              {t.topicNames && t.topicNames.length > 0 && <p className="truncate font-mono text-xs text-slate-500">Topics: {t.topicNames.join(', ')}</p>}
                              <p className="font-mono text-xs text-gray-400">{t.correctAnswers}/{t.totalQuestions} correct · {t.completedAt ? new Date(t.completedAt).toLocaleDateString() : ''}</p>
                            </div>
                            {!t.isClassTest && <AppIcon glyph="↗" size={17} />}
                          </>
                        );
                        const itemClass = 'flex min-h-16 w-full items-center gap-3 rounded-lg border-b border-gray-50 px-2 py-2 text-left last:border-0';
                        return t.isClassTest
                          ? <div key={t.id} className={itemClass}>{content}</div>
                          : <button key={t.id} type="button" onClick={() => navigate(`/test/${t.id}/results`)} className={`${itemClass} transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500`}>{content}</button>;
                      })}
                    </div>
                  )
                )}

                {contentTab === 'lessons' && (
                  lessonHistoryLoading ? (
                    <p className="py-12 text-center text-sm text-gray-500">Loading completed lessons…</p>
                  ) : lessonHistoryError ? (
                    <p className="py-12 text-center text-sm text-gray-600">Completed lessons could not be loaded. <button type="button" onClick={() => { void retryLessonHistory(); }} className="font-semibold text-amber-700 hover:underline">Try again</button></p>
                  ) : lessonHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12">
                      <p className="font-mono text-sm text-gray-500">No completed lessons yet.</p>
                      <button onClick={() => navigate('/subjects')} className="font-mono text-sm font-semibold text-amber-700 hover:underline">Browse lessons →</button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="mb-3 font-mono text-xs text-gray-500">Recently completed · {profile?.stats?.completedLessons ?? lessonHistory.length} total</p>
                      {lessonHistory.map((lesson) => (
                        <button key={`${lesson.id}-${lesson.completedAt}`} type="button" onClick={() => navigate(`/lessons/${lesson.id}`)}
                          className="flex min-h-16 w-full items-center gap-3 rounded-lg border-b border-gray-100 px-2 py-2 text-left transition-colors last:border-0 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50"><AppIcon glyph="book-check" size={18} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono text-sm font-semibold text-gray-800">{lesson.name}</span>
                            <span className="block truncate font-mono text-xs text-gray-500">{lesson.subject} · {lesson.chapter}</span>
                          </span>
                          <span className="shrink-0 text-right font-mono text-[11px] text-gray-400">{new Date(lesson.completedAt).toLocaleDateString()}</span>
                        </button>
                      ))}
                      <button onClick={() => navigate('/subjects')} className="mt-2 min-h-10 font-mono text-sm font-semibold text-amber-700 hover:underline">Continue learning →</button>
                    </div>
                  )
                )}

                {contentTab === 'achievements' && (
                  profile?.badges && profile.badges.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {profile.badges.map((b, index) => {
                        const tones = [
                          'bg-amber-100 text-amber-800 ring-amber-200',
                          'bg-sky-100 text-sky-800 ring-sky-200',
                          'bg-violet-100 text-violet-800 ring-violet-200',
                          'bg-emerald-100 text-emerald-800 ring-emerald-200',
                        ];
                        return <article key={b.id} className="flex min-h-28 items-center gap-4 rounded-xl border border-[#EEE7DB] bg-[#FFFEFC] p-4 transition-colors hover:bg-amber-50/70">
                          <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ring-4 ${tones[index % tones.length]}`}><AppIcon glyph={b.icon} size={26} /></span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-slate-900">{b.name}</span>
                            <span className="mt-1 block line-clamp-2 text-xs leading-5 text-slate-600">{b.description}</span>
                            <span className="mt-1 block text-[11px] text-slate-500">Earned {new Date(b.earnedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </span>
                        </article>;
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <p className="font-mono text-sm text-gray-500">No achievements yet.</p>
                      <button onClick={() => navigate('/test')} className="font-mono text-sm font-semibold text-amber-700 hover:underline">Take a test to earn your first badge →</button>
                    </div>
                  )
                )}

              </div>
            </div>
      </div>
    </div>
  );
};

export default ProfilePage;
