import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { Badge } from '../../../shared/ui/Badge';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

export const TeacherAnalyticsPage = () => {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['teacher-analytics'],
    queryFn: api.teacher.getAnalytics,
  });

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top' as const } },
  };

  const subjectPerformanceData = {
    labels: analytics?.weeklyTrend.map(w => w.week) || [],
    datasets: [
      {
        label: 'Avg Score (%)',
        data: analytics?.weeklyTrend.map(w => w.avgScore) || [],
        backgroundColor: 'rgba(155, 89, 182, 0.6)',
        borderColor: 'rgba(155, 89, 182, 1)',
        borderWidth: 2,
      },
    ],
  };

  const progressData = {
    labels: analytics?.weeklyTrend.map(w => w.week) || [],
    datasets: [
      {
        label: 'Submissions',
        data: analytics?.weeklyTrend.map(w => w.submissions) || [],
        borderColor: 'rgba(155, 89, 182, 1)',
        backgroundColor: 'rgba(155, 89, 182, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const distributionData = {
    labels: ['Excellent (80%+)', 'Good (60-80%)', 'Need Help (<60%)'],
    datasets: [
      {
        data: [
          analytics?.scoreDistribution.excellent || 0,
          analytics?.scoreDistribution.good || 0,
          analytics?.scoreDistribution.needHelp || 0,
        ],
        backgroundColor: ['rgba(46, 204, 113, 0.8)', 'rgba(241, 196, 15, 0.8)', 'rgba(231, 76, 60, 0.8)'],
        borderWidth: 2,
        borderColor: '#fff',
      },
    ],
  };

  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonCard /><SkeletonCard />
          </div>
        </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Insights</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="📈" /> Student Analytics</h1>
            <p className="text-sm text-slate-600 mt-0.5">Comprehensive insights into class performance and test submissions</p>
          </div>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
            <p className="text-xs font-medium text-slate-500 mb-1">Total Students</p>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900">{analytics?.totalStudents || 0}</p>
          </Card>
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
            <p className="text-xs font-medium text-slate-500 mb-1">Class Average</p>
            <p className="text-2xl sm:text-3xl font-bold text-indigo-700">{analytics?.avgScore || 0}%</p>
          </Card>
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
            <p className="text-xs font-medium text-slate-500 mb-1">Completion Rate</p>
            <p className="text-2xl sm:text-3xl font-bold text-amber-700">{analytics?.completionRate || 0}%</p>
          </Card>
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
            <p className="text-xs font-medium text-slate-500 mb-1">Total Submissions</p>
            <p className="text-2xl sm:text-3xl font-bold text-emerald-700">{analytics?.totalSubmissions || 0}</p>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3 flex items-center gap-2"><AppIcon glyph="📊" /> Weekly Avg Score</h2>
            <div className="h-64 sm:h-72 lg:h-80">
              <Bar data={subjectPerformanceData} options={chartOptions} />
            </div>
          </Card>
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3 flex items-center gap-2"><AppIcon glyph="👥" /> Score Distribution</h2>
            <div className="h-64 sm:h-72 lg:h-80 flex items-center justify-center">
              {(analytics?.scoreDistribution.excellent || 0) + (analytics?.scoreDistribution.good || 0) + (analytics?.scoreDistribution.needHelp || 0) > 0 ? (
                <Doughnut data={distributionData} options={chartOptions} />
              ) : (
                <div className="text-center text-slate-500">
                  <p className="text-4xl mb-2"><AppIcon glyph="📊" /></p>
                  <p className="text-sm">No submissions yet</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3 flex items-center gap-2"><AppIcon glyph="📈" /> Weekly Submissions</h2>
          <div className="h-64 sm:h-72 lg:h-80">
            <Line data={progressData} options={chartOptions} />
          </div>
        </Card>

        {/* Top Performers */}
        <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3 flex items-center gap-2"><AppIcon glyph="🏆" /> Top Performers</h2>
          {(analytics?.topPerformers || []).length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-6">No submissions yet to rank students</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
              {(analytics?.topPerformers || []).map((student, index) => (
                <div key={student.id} className="p-3.5 bg-white rounded-xl border border-[#E5DDD0] hover:border-amber-300 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm sm:text-base font-bold text-slate-900">{student.name}</p>
                    <Badge variant="success" size="sm">{student.avgScore}%</Badge>
                  </div>
                  <div className="text-xs text-slate-600 flex items-center justify-between">
                    <span>Tests: {student.testsCompleted}</span>
                    <span className="font-semibold text-amber-800">Rank #{index + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Students Needing Attention */}
        <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3 flex items-center gap-2"><AppIcon glyph="⚠️" /> Students Needing Attention</h2>
          {(analytics?.needingAttention || []).length === 0 ? (
            <div className="text-center py-6">
              <p className="text-4xl mb-2"><AppIcon glyph="✅" /></p>
              <p className="text-sm text-slate-600">All students are performing well!</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {(analytics?.needingAttention || []).map((student) => (
                <div key={student.id} className="p-3.5 bg-rose-50/70 rounded-xl border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex-1">
                    <p className="text-sm sm:text-base font-bold text-slate-900">{student.name}</p>
                    <p className="text-xs text-slate-600">{student.testsCompleted} tests completed</p>
                  </div>
                  <Badge variant="danger" size="sm">{student.avgScore}% avg</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
  );
};

export default TeacherAnalyticsPage;
