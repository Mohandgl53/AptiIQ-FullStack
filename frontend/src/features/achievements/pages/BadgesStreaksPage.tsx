import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardNav } from '../../dashboard/components/DashboardNav';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { Card } from '../../../shared/ui/Card';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import type { Badge, Profile } from '../../../shared/types';

type BadgeCategory = 'Learning' | 'Practice' | 'Consistency' | 'Mastery';
type BadgeDefinition = {
  criteriaType: string;
  name: string;
  description: string;
  icon: string;
  category: BadgeCategory;
  tone: string;
  progress?: { value: (profile: ProfileData, highestScore: number) => number; target: number; unit: string };
};
type ProfileData = Profile;

const BADGES: BadgeDefinition[] = [
  { criteriaType: 'FIRST_LESSON', name: 'First Page', description: 'Complete your first learning lesson.', icon: 'book', category: 'Learning', tone: 'sky', progress: { value: (p) => p.stats.completedLessons, target: 1, unit: 'lesson' } },
  { criteriaType: 'FAST_LEARNER', name: '10-Lesson Run', description: 'Complete ten learning lessons.', icon: 'book-check', category: 'Learning', tone: 'teal', progress: { value: (p) => p.stats.completedLessons, target: 10, unit: 'lessons' } },
  { criteriaType: 'LESSONS_25', name: 'Learning Cartographer', description: 'Complete twenty-five learning lessons.', icon: 'map', category: 'Learning', tone: 'indigo', progress: { value: (p) => p.stats.completedLessons, target: 25, unit: 'lessons' } },
  { criteriaType: 'DOMAIN_EXPLORER', name: 'Three-Domain Explorer', description: 'Complete lessons in quantitative, reasoning, and verbal learning.', icon: 'brain-circuit', category: 'Learning', tone: 'violet' },
  { criteriaType: 'FIRST_TEST', name: 'First Attempt', description: 'Complete your first practice or class test.', icon: 'target', category: 'Practice', tone: 'rose', progress: { value: (p) => p.stats.totalTests, target: 1, unit: 'test' } },
  { criteriaType: 'TESTS_5', name: 'Five-Test Foundation', description: 'Complete five practice or class tests.', icon: 'clipboard', category: 'Practice', tone: 'blue', progress: { value: (p) => p.stats.totalTests, target: 5, unit: 'tests' } },
  { criteriaType: 'TESTS_10', name: 'Practice Builder', description: 'Complete ten practice or class tests.', icon: 'chart-bars', category: 'Practice', tone: 'cyan', progress: { value: (p) => p.stats.totalTests, target: 10, unit: 'tests' } },
  { criteriaType: 'TESTS_25', name: 'Test Strategist', description: 'Complete twenty-five practice or class tests.', icon: 'chart-combined', category: 'Practice', tone: 'amber', progress: { value: (p) => p.stats.totalTests, target: 25, unit: 'tests' } },
  { criteriaType: 'TESTS_50', name: 'Test Marathon', description: 'Complete fifty practice or class tests.', icon: 'trophy', category: 'Practice', tone: 'orange', progress: { value: (p) => p.stats.totalTests, target: 50, unit: 'tests' } },
  { criteriaType: 'STREAK_3', name: 'Three-Day Rhythm', description: 'Study on three consecutive days.', icon: 'clock', category: 'Consistency', tone: 'blue', progress: { value: (p) => p.currentStreak, target: 3, unit: 'days' } },
  { criteriaType: 'STREAK_7', name: 'Weekly Rhythm', description: 'Study on seven consecutive days.', icon: 'calendar', category: 'Consistency', tone: 'teal', progress: { value: (p) => p.currentStreak, target: 7, unit: 'days' } },
  { criteriaType: 'STREAK_14', name: 'Fortnight Focus', description: 'Study on fourteen consecutive days.', icon: 'flame', category: 'Consistency', tone: 'orange', progress: { value: (p) => p.currentStreak, target: 14, unit: 'days' } },
  { criteriaType: 'STREAK_30', name: 'Month of Momentum', description: 'Study on thirty consecutive days.', icon: 'rocket', category: 'Consistency', tone: 'violet', progress: { value: (p) => p.currentStreak, target: 30, unit: 'days' } },
  { criteriaType: 'STREAK_100', name: 'Century of Study', description: 'Study on one hundred consecutive days.', icon: 'crown', category: 'Consistency', tone: 'amber', progress: { value: (p) => p.currentStreak, target: 100, unit: 'days' } },
  { criteriaType: 'HIGH_SCORER', name: '90% Club', description: 'Score at least 90% on a completed test.', icon: 'gauge', category: 'Mastery', tone: 'emerald', progress: { value: (_p, score) => score, target: 90, unit: '%' } },
  { criteriaType: 'PERFECT_SCORE', name: 'Flawless Run', description: 'Score 100% on a completed test.', icon: 'sparkles', category: 'Mastery', tone: 'fuchsia', progress: { value: (_p, score) => score, target: 100, unit: '%' } },
  { criteriaType: 'SUBJECT_MASTERY', name: 'Subject Finisher', description: 'Complete every lesson in one subject.', icon: 'graduation', category: 'Mastery', tone: 'indigo' },
  { criteriaType: 'DIFFICULTY_CLIMBER', name: 'Hard-Question Climber', description: 'Answer twenty hard questions correctly.', icon: 'chart-down', category: 'Mastery', tone: 'rose' },
  { criteriaType: 'IMPROVEMENT_20', name: 'Personal Best Lift', description: 'Improve your score by twenty percentage points between tests.', icon: 'trending-up', category: 'Mastery', tone: 'green' },
];

const TONE_STYLES: Record<string, { icon: string; surface: string; border: string }> = {
  sky: { icon: 'text-sky-700', surface: 'bg-sky-50', border: 'border-sky-200' },
  teal: { icon: 'text-teal-700', surface: 'bg-teal-50', border: 'border-teal-200' },
  indigo: { icon: 'text-indigo-700', surface: 'bg-indigo-50', border: 'border-indigo-200' },
  violet: { icon: 'text-violet-700', surface: 'bg-violet-50', border: 'border-violet-200' },
  rose: { icon: 'text-rose-700', surface: 'bg-rose-50', border: 'border-rose-200' },
  blue: { icon: 'text-blue-700', surface: 'bg-blue-50', border: 'border-blue-200' },
  cyan: { icon: 'text-cyan-700', surface: 'bg-cyan-50', border: 'border-cyan-200' },
  amber: { icon: 'text-amber-700', surface: 'bg-amber-50', border: 'border-amber-200' },
  orange: { icon: 'text-orange-700', surface: 'bg-orange-50', border: 'border-orange-200' },
  emerald: { icon: 'text-emerald-700', surface: 'bg-emerald-50', border: 'border-emerald-200' },
  fuchsia: { icon: 'text-fuchsia-700', surface: 'bg-fuchsia-50', border: 'border-fuchsia-200' },
  green: { icon: 'text-green-700', surface: 'bg-green-50', border: 'border-green-200' },
};

const localDayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function makeTwelveWeekCalendar() {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setDate(monday.getDate() - 77);
  return Array.from({ length: 84 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { date, key: localDayKey(date), future: date > today };
  });
}

const BadgesStreaksPage = () => {
  const [activeTab, setActiveTab] = useState<'badges' | 'streaks'>('badges');
  const { data: profile, isLoading } = useQuery({ queryKey: [QUERY_KEYS.PROFILE], queryFn: api.profile.get });
  const { data: analytics } = useQuery({ queryKey: [QUERY_KEYS.ANALYTICS], queryFn: api.analytics.get });
  const currentYear = new Date().getFullYear();
  const { data: activity } = useQuery({
    queryKey: ['profile-activity', currentYear],
    queryFn: () => api.profile.getActivity(currentYear),
  });

  const earnedByCriteria = useMemo(() => {
    const result = new Map<string, Badge>();
    for (const earned of profile?.badges || []) {
      const definition = BADGES.find((badge) => badge.criteriaType === earned.criteriaType || badge.name === earned.name);
      if (definition) result.set(definition.criteriaType, earned);
    }
    return result;
  }, [profile?.badges]);
  const highestScore = analytics?.highestScore || 0;
  const days = useMemo(() => makeTwelveWeekCalendar(), []);
  const activityByDate = new Map((activity?.activities || []).map((day) => [day.date, day]));
  const activeToday = (activityByDate.get(localDayKey(new Date()))?.count || 0) > 0;
  const nextMilestone = [3, 7, 14, 30, 100].find((milestone) => milestone > (profile?.currentStreak || 0)) ?? 100;
  const currentStreakProgress = Math.min(100, Math.round(((profile?.currentStreak || 0) / nextMilestone) * 100));

  if (isLoading || !profile) {
    return <div className="flex flex-col gap-4 lg:flex-row lg:gap-8"><DashboardNav /><div className="flex-1 space-y-4 px-3 sm:px-4 lg:px-0"><SkeletonCard /><SkeletonCard /></div></div>;
  }

  const categories: BadgeCategory[] = ['Learning', 'Practice', 'Consistency', 'Mastery'];
  const tabs = [
    { id: 'badges' as const, label: 'Badge collection', icon: 'award' },
    { id: 'streaks' as const, label: 'Study streak', icon: 'calendar' },
  ];

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
      <DashboardNav />
      <main className="min-w-0 flex-1 space-y-5 px-3 pb-20 sm:px-4 lg:px-0 lg:pb-8">
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-amber-800"><AppIcon glyph="award" /> Progress rewards</p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Badges & streaks</h1>
            <p className="mt-1 text-sm text-slate-600">Every badge marks a different learning milestone.</p>
          </div>
          <div className="text-sm text-slate-600"><strong className="text-slate-900">{earnedByCriteria.size}</strong> of {BADGES.length} badges earned</div>
        </header>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Learning reward summary">
          <Card className="flex min-h-[104px] items-center gap-3 bg-[#FFFEFC]">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-amber-200 bg-amber-50"><AppIcon glyph="medal" size={24} /></span>
            <span><span className="block text-2xl font-bold text-slate-900">{earnedByCriteria.size}<span className="text-base font-medium text-slate-500"> / {BADGES.length}</span></span><span className="text-sm text-slate-600">Badges collected</span></span>
          </Card>
          <Card className="flex min-h-[104px] items-center gap-3 bg-[#FFFEFC]">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-orange-200 bg-orange-50"><AppIcon glyph="flame" size={24} /></span>
            <span><span className="block text-2xl font-bold text-slate-900">{profile.currentStreak}<span className="ml-1 text-base font-medium text-slate-500">days</span></span><span className="text-sm text-slate-600">Current study streak</span></span>
          </Card>
          <Card className="flex min-h-[104px] items-center gap-3 bg-[#FFFEFC]">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-violet-200 bg-violet-50"><AppIcon glyph="crown" size={24} /></span>
            <span><span className="block text-2xl font-bold text-slate-900">{profile.longestStreak}<span className="ml-1 text-base font-medium text-slate-500">days</span></span><span className="text-sm text-slate-600">Personal best</span></span>
          </Card>
        </section>

        <div className="flex gap-2 border-b border-[#D8CCBA]" role="tablist" aria-label="Reward sections">
          {tabs.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors ${activeTab === tab.id ? 'border-amber-700 text-amber-900' : 'border-transparent text-slate-600 hover:text-slate-900'}`}><AppIcon glyph={tab.icon} />{tab.label}</button>)}
        </div>

        {activeTab === 'badges' ? (
          <div className="space-y-6">
            {categories.map((category) => {
              const entries = BADGES.filter((badge) => badge.category === category);
              return <section key={category} aria-labelledby={`badge-category-${category}`}>
                <div className="mb-3 flex items-baseline justify-between gap-3"><h2 id={`badge-category-${category}`} className="text-lg font-bold text-slate-900">{category}</h2><span className="text-xs text-slate-500">{entries.filter((badge) => earnedByCriteria.has(badge.criteriaType)).length} / {entries.length} earned</span></div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {entries.map((badge) => {
                    const earned = earnedByCriteria.get(badge.criteriaType);
                    const tone = TONE_STYLES[badge.tone];
                    const currentProgress = badge.progress ? Math.max(0, badge.progress.value(profile, highestScore)) : 0;
                    const percent = badge.progress ? Math.min(100, Math.round((currentProgress / badge.progress.target) * 100)) : 0;
                    return <article key={badge.criteriaType} className={`flex min-h-[154px] gap-3 rounded-lg border bg-[#FFFEFC] p-4 shadow-[0_2px_7px_rgba(80,60,35,0.06)] ${earned ? tone.border : 'border-[#E8E0D4]'}`}>
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${tone.border} ${tone.surface} ${tone.icon}`}><AppIcon glyph={badge.icon} size={24} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-slate-900">{badge.name}</h3>{earned && <span title="Earned" className="mt-0.5 text-xs font-semibold text-emerald-700"><AppIcon glyph="circle-check" /> Earned</span>}</div>
                        <p className="mt-1 min-h-10 text-sm leading-5 text-slate-600">{badge.description}</p>
                        {earned ? <p className="mt-2 text-xs text-slate-500">Earned {new Date(earned.earnedAt).toLocaleDateString()}</p> : badge.progress ? <div className="mt-2"><div className="mb-1 flex justify-between text-xs text-slate-500"><span>Progress</span><span>{Math.min(currentProgress, badge.progress.target)} / {badge.progress.target} {badge.progress.unit}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#EDE7DD]"><div className={`h-full rounded-full ${tone.icon.replace('text-', 'bg-')}`} style={{ width: `${percent}%` }} /></div></div> : <p className="mt-2 text-xs font-medium text-slate-500">Unlock condition: {badge.description}</p>}
                      </div>
                    </article>;
                  })}
                </div>
              </section>;
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <Card className="bg-[#FFFEFC]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div><p className="text-sm font-semibold text-slate-600">Today’s rhythm</p><p className="mt-1 text-4xl font-bold tracking-tight text-slate-900">{profile.currentStreak}<span className="ml-2 text-base font-medium text-slate-500">day streak</span></p><p className="mt-2 text-sm text-slate-600">{activeToday ? 'You have logged learning activity today. Your streak is safe.' : 'Complete one lesson or test today to keep the streak going.'}</p></div>
                  <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-orange-700"><AppIcon glyph="flame" size={29} /></span>
                </div>
                <div className="mt-5"><div className="mb-1.5 flex justify-between text-xs text-slate-600"><span>Next milestone · {nextMilestone} days</span><span>{profile.currentStreak} / {nextMilestone}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#EDE7DD]"><div className="h-full rounded-full bg-orange-500 transition-[width]" style={{ width: `${currentStreakProgress}%` }} /></div></div>
              </Card>
              <Card className="flex min-h-[145px] items-center gap-4 bg-[#FFFEFC]">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 text-violet-700"><AppIcon glyph="crown" size={28} /></span>
                <div><p className="text-sm font-semibold text-slate-600">Longest streak</p><p className="mt-1 text-3xl font-bold text-slate-900">{profile.longestStreak}<span className="ml-2 text-sm font-medium text-slate-500">days</span></p><p className="mt-1 text-sm text-slate-600">Your personal best, built one day at a time.</p></div>
              </Card>
            </div>

            <Card className="bg-[#FFFEFC]">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-lg font-bold text-slate-900">Your last 12 weeks</h2><p className="text-sm text-slate-600">A day counts when you complete at least one lesson or test.</p></div><p className="text-sm text-slate-600"><strong className="text-slate-900">{activity?.activeDays ?? 0}</strong> active days this year</p></div>
              <div className="overflow-x-auto pb-1"><div className="grid min-w-[540px] grid-flow-col grid-rows-7 gap-1" role="img" aria-label="Activity calendar for the last 12 weeks">
                {days.map(({ key, date, future }) => {
                  const record = activityByDate.get(key);
                  const count = record?.count || 0;
                  const label = count ? `${record?.lessons || 0} lessons and ${record?.tests || 0} tests on ${date.toLocaleDateString()}` : `No completed lessons or tests on ${date.toLocaleDateString()}`;
                  const shade = count === 0 ? 'bg-[#EEEAE4]' : count === 1 ? 'bg-emerald-200' : count < 4 ? 'bg-emerald-400' : 'bg-emerald-700';
                  return <span key={key} title={label} aria-label={label} className={`h-3.5 w-3.5 rounded-[3px] ${future ? 'bg-transparent' : shade}`} />;
                })}
              </div></div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500"><span>Streaks use your account’s timezone. Multiple activities in one day count as one streak day.</span><span className="flex items-center gap-1.5" aria-label="Activity intensity legend">Less <i className="h-3 w-3 rounded-[3px] bg-[#EEEAE4]" /><i className="h-3 w-3 rounded-[3px] bg-emerald-200" /><i className="h-3 w-3 rounded-[3px] bg-emerald-400" /><i className="h-3 w-3 rounded-[3px] bg-emerald-700" /> More</span></div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default BadgesStreaksPage;
