import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { Card } from '../../../shared/ui/Card';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { DashboardNav } from '../../dashboard/components/DashboardNav';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler);

const axisColor = '#80776A';
const gridColor = 'rgba(150, 130, 105, 0.13)';
const chartPalette = ['#527C9A', '#548E78', '#C08A48', '#8C75A7', '#B66E62', '#4D969A'];

const baseChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 350 },
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: '#26384A', padding: 11, cornerRadius: 8, titleFont: { weight: 600 } },
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: axisColor, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
    y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: axisColor }, border: { display: false } },
  },
};

const localDayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const AnalyticsPage = () => {
  const [period, setPeriod] = useState<7 | 30>(30);
  const year = new Date().getFullYear();
  const { data: analytics, isLoading: analyticsLoading, isError } = useQuery({ queryKey: [QUERY_KEYS.ANALYTICS], queryFn: api.analytics.get });
  const { data: profile } = useQuery({ queryKey: [QUERY_KEYS.PROFILE], queryFn: api.profile.get });
  const { data: activity } = useQuery({ queryKey: ['profile-activity', year], queryFn: () => api.profile.getActivity(year) });

  const recentScores = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - period);
    return (analytics?.performanceOverTime || []).filter((item) => new Date(`${item.date}T00:00:00`) >= cutoff);
  }, [analytics?.performanceOverTime, period]);

  const scoreData = {
    labels: recentScores.map((item) => new Date(`${item.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'Score',
      data: recentScores.map((item) => item.score),
      borderColor: '#2F756C',
      backgroundColor: 'rgba(47, 117, 108, 0.12)',
      pointBackgroundColor: '#2F756C',
      pointBorderColor: '#FFFEFC',
      pointBorderWidth: 2,
      pointRadius: recentScores.length > 16 ? 2 : 4,
      pointHoverRadius: 6,
      borderWidth: 2.5,
      tension: 0.32,
      fill: true,
    }],
  };

  const subjectData = {
    labels: (analytics?.subjectPerformance || []).map((subject) => subject.subject),
    datasets: [{
      label: 'Average score',
      data: (analytics?.subjectPerformance || []).map((subject) => subject.avgScore),
      backgroundColor: chartPalette,
      borderRadius: 5,
      barThickness: 15,
    }],
  };

  const subjectMixData = {
    labels: (analytics?.subjectPerformance || []).map((subject) => subject.subject),
    datasets: [{
      label: 'Tests taken',
      data: (analytics?.subjectPerformance || []).map((subject) => subject.tests),
      backgroundColor: chartPalette,
      borderColor: '#FFFEFC',
      borderWidth: 2,
      hoverOffset: 6,
    }],
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '56%',
    animation: { duration: 350 },
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8, color: axisColor, font: { size: 11 } },
      },
      tooltip: baseChartOptions.plugins.tooltip,
    },
  };

  const difficultyData = {
    labels: ['Easy', 'Medium', 'Hard'],
    datasets: [{ label: 'Correct answers', data: [analytics?.difficultyBreakdown.EASY || 0, analytics?.difficultyBreakdown.MEDIUM || 0, analytics?.difficultyBreakdown.HARD || 0], backgroundColor: ['#5B9B7B', '#C3984C', '#B86659'], borderRadius: 5, barThickness: 18 }],
  };

  const dailyActivity = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 30 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      date.setDate(date.getDate() - 29 + index);
      return { date, count: 0 };
    }).map((day) => ({ ...day, count: activity?.activities.find((item) => item.date === localDayKey(day.date))?.count || 0 }));
  }, [activity?.activities]);

  const activityData = {
    labels: dailyActivity.map((day, index) => index % 5 === 0 || index === 29 ? day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''),
    datasets: [{ label: 'Completed lessons and tests', data: dailyActivity.map((day) => day.count), backgroundColor: '#87A987', hoverBackgroundColor: '#4A8065', borderRadius: 3, barPercentage: 0.82, categoryPercentage: 0.88 }],
  };

  const avgTime = analytics?.totalTests ? Math.round((analytics.totalTimeSpentMinutes || 0) / analytics.totalTests) : 0;
  const isLoading = analyticsLoading;

  if (isLoading) return <div className="flex flex-col gap-4 lg:flex-row lg:gap-8"><DashboardNav /><div className="min-w-0 flex-1 space-y-4"><div className="h-9 w-56 animate-pulse rounded bg-[#EAE3D7]" /><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} />)}</div><div className="grid gap-4 xl:grid-cols-2"><SkeletonCard /><SkeletonCard /></div></div></div>;

  const empty = (!analytics || analytics.totalTests === 0) && (!activity || activity.totalActivities === 0);
  const metricItems = [
    { label: 'Tests completed', value: analytics?.totalTests || 0, detail: 'Practice and class tests', icon: 'clipboard', color: 'text-blue-700', surface: 'bg-blue-50 border-blue-200' },
    { label: 'Average score', value: `${analytics?.averageScore || 0}%`, detail: 'Across completed tests', icon: 'chart-spline', color: 'text-teal-700', surface: 'bg-teal-50 border-teal-200' },
    { label: 'Study days', value: activity?.activeDays || 0, detail: `Active days in ${year}`, icon: 'calendar', color: 'text-amber-700', surface: 'bg-amber-50 border-amber-200' },
    { label: 'Lessons completed', value: profile?.stats.completedLessons || 0, detail: 'Learning progress', icon: 'book-check', color: 'text-violet-700', surface: 'bg-violet-50 border-violet-200' },
  ];

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
      <DashboardNav />
      <main className="min-w-0 flex-1 space-y-5 pb-8">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-teal-800"><AppIcon glyph="chart-combined" /> Learning insights</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Analytics</h1>
          <p className="mt-1 text-sm text-slate-600">See your practice, learning rhythm, and score trends in one place.</p>
        </div>
        <p className="text-xs text-slate-500">Scores include practice and submitted class tests.</p>
      </header>

      {isError ? <Card className="border-rose-200 bg-rose-50/70"><p className="font-semibold text-rose-900">Analytics could not load</p><p className="mt-1 text-sm text-rose-800">Check your connection and try again.</p></Card> : null}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key learning metrics">
        {metricItems.map((metric) => <Card key={metric.label} className="flex min-h-[112px] items-center gap-3 bg-[#FFFEFC]">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${metric.surface}`}><AppIcon glyph={metric.icon} size={22} /></span>
          <span className="min-w-0"><span className="block truncate text-xs font-medium text-slate-500">{metric.label}</span><span className="block text-2xl font-bold leading-8 text-slate-900">{metric.value}</span><span className="block truncate text-xs text-slate-500">{metric.detail}</span></span>
        </Card>)}
      </section>

      {empty ? (
        <Card className="flex min-h-64 flex-col items-center justify-center bg-[#FFFEFC] px-6 py-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700"><AppIcon glyph="chart-spline" size={28} /></span>
          <h2 className="mt-4 text-lg font-bold text-slate-900">Your learning charts will grow here</h2>
          <p className="mt-1 max-w-md text-sm text-slate-600">Complete a practice test to see score trends and subject comparisons. Lessons you finish will appear in your activity chart.</p>
        </Card>
      ) : (
        <>
          <section className="grid gap-4 xl:grid-cols-[1.45fr_0.85fr]">
            <Card className="bg-[#FFFEFC]">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">Score trend</h2><p className="text-sm text-slate-600">Each point is one completed test.</p></div><div className="flex rounded-lg border border-[#DDD3C6] bg-[#F8F5EF] p-0.5" role="group" aria-label="Score trend period">{([7, 30] as const).map((days) => <button key={days} type="button" onClick={() => setPeriod(days)} aria-pressed={period === days} className={`min-h-8 rounded-md px-3 text-xs font-semibold ${period === days ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{days} days</button>)}</div></div>
              <p className="mb-2 text-3xl font-bold text-slate-900">{analytics?.averageScore || 0}<span className="ml-1 text-base font-semibold text-slate-500">% overall average</span></p>
              {recentScores.length ? <div className="h-56 sm:h-64"><Line data={scoreData} options={{ ...baseChartOptions, scales: { ...baseChartOptions.scales, y: { ...baseChartOptions.scales.y, min: 0, max: 100, ticks: { ...baseChartOptions.scales.y.ticks, callback: (value) => `${value}%` } } } }} /></div> : <div className="flex h-56 items-center justify-center rounded-lg bg-[#F8F5EF] text-sm text-slate-600">No test scores from the last {period} days.</div>}
            </Card>

            <Card className="bg-[#FFFEFC]">
              <div className="mb-4"><h2 className="text-lg font-bold text-slate-900">Subject performance</h2><p className="text-sm text-slate-600">Average score and test count by subject.</p></div>
              {analytics?.subjectPerformance.length ? <div className="h-56 sm:h-64"><Bar data={subjectData} options={{ ...baseChartOptions, indexAxis: 'y' as const, scales: { x: { ...baseChartOptions.scales.x, min: 0, max: 100, ticks: { ...baseChartOptions.scales.x.ticks, callback: (value) => `${value}%` } }, y: { ...baseChartOptions.scales.y, grid: { display: false } } } }} /></div> : <div className="flex h-56 items-center justify-center text-sm text-slate-600">Subject scores appear after your next test.</div>}
              <div className="mt-3 flex flex-wrap gap-2">{(analytics?.subjectPerformance || []).map((subject) => <span key={subject.subject} className="rounded-md border border-[#E5DDD0] bg-[#FAF7F1] px-2 py-1 text-xs text-slate-600">{subject.subject} · {subject.tests} tests</span>)}</div>
            </Card>
          </section>

          <section className="grid gap-4 xl:grid-cols-3">
            <Card className="bg-[#FFFEFC]">
              <div className="mb-4"><h2 className="text-lg font-bold text-slate-900">Study activity</h2><p className="text-sm text-slate-600">Completed lessons and tests over the past 30 days.</p></div>
              <div className="h-52"><Bar data={activityData} options={{ ...baseChartOptions, scales: { ...baseChartOptions.scales, y: { ...baseChartOptions.scales.y, ticks: { ...baseChartOptions.scales.y.ticks, precision: 0 } } } }} /></div>
              <p className="mt-2 text-xs text-slate-500">{activity?.activeDays || 0} days with at least one completed activity this year</p>
            </Card>

            <Card className="bg-[#FFFEFC]">
              <div className="mb-4"><h2 className="text-lg font-bold text-slate-900">Accuracy by difficulty</h2><p className="text-sm text-slate-600">Correct answers across practice-test questions.</p></div>
              <div className="h-52"><Bar data={difficultyData} options={{ ...baseChartOptions, indexAxis: 'y' as const, scales: { x: { ...baseChartOptions.scales.x, min: 0, max: 100, ticks: { ...baseChartOptions.scales.x.ticks, callback: (value) => `${value}%` } }, y: { ...baseChartOptions.scales.y, grid: { display: false } } } }} /></div>
              <p className="mt-2 text-xs text-slate-500">Time spent: {Math.round((analytics?.totalTimeSpentMinutes || 0) / 60)}h total · about {avgTime} min per test</p>
            </Card>

            <Card className="bg-[#FFFEFC]">
              <div className="mb-4 flex items-start gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-200 bg-violet-50 text-violet-700"><AppIcon glyph="chart-combined" size={16} /></span>
                <div><h2 className="text-lg font-bold text-slate-900">Test mix by subject</h2><p className="text-sm text-slate-600">Share of completed tests across subjects.</p></div>
              </div>
              {analytics?.subjectPerformance.length ? <div className="h-52"><Doughnut data={subjectMixData} options={pieOptions} /></div> : <div className="flex h-52 items-center justify-center rounded-lg bg-[#F8F5EF] text-sm text-slate-600">Subject mix appears after your next test.</div>}
              <div className="mt-2 flex flex-wrap gap-2">{(analytics?.subjectPerformance || []).map((subject, index) => <span key={subject.subject} className="inline-flex items-center gap-1.5 rounded-md border border-[#E5DDD0] bg-[#FAF7F1] px-2 py-1 text-xs text-slate-600"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: chartPalette[index % chartPalette.length] }} />{subject.subject} · {subject.tests}</span>)}</div>
            </Card>
          </section>

          <Card className="bg-[#FFFEFC]">
            <div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">Recent tests</h2><p className="text-sm text-slate-600">Your latest results, newest first.</p></div><span className="text-sm text-slate-500">Best: <strong className="text-slate-900">{analytics?.highestScore || 0}%</strong></span></div>
            {analytics?.recentTests.length ? <div className="divide-y divide-[#EAE3D8]">{analytics.recentTests.slice(0, 6).map((test) => <div key={`${test.isTeacherTest ? 'class-' : 'practice-'}${test.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5DDD0] bg-[#F8F5EF] text-slate-600"><AppIcon glyph={test.isTeacherTest ? 'school' : 'clipboard'} /></span><span className="min-w-0"><strong className="block truncate text-sm text-slate-900">{test.chapter || test.subject || (test.isTeacherTest ? 'Class test' : 'Practice test')}</strong><span className="block text-xs text-slate-500">{test.isTeacherTest ? 'Class test' : 'Practice'}{test.completedAt ? ` · ${new Date(test.completedAt).toLocaleDateString()}` : ''} · {test.correctAnswers}/{test.totalQuestions} correct</span></span></div>
              <span className={`shrink-0 rounded-md px-2.5 py-1 text-sm font-bold ${test.score >= 80 ? 'bg-emerald-50 text-emerald-800' : test.score >= 60 ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-800'}`}>{test.score}%</span>
            </div>)}</div> : <p className="text-sm text-slate-600">No test results yet.</p>}
          </Card>
        </>
      )}
      </main>
    </div>
  );
};

export default AnalyticsPage;
