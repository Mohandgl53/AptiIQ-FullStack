import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { Badge } from '../../../shared/ui/Badge';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { TeacherNav } from '../components/TeacherNav';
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
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <TeacherNav />
        <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonCard /><SkeletonCard />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <TeacherNav />
      <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-primary mb-1 sm:mb-2">{<AppIcon glyph="📈" />} Student Analytics</h1>
          <p className="text-xs sm:text-sm text-gray-600">Comprehensive insights into student performance</p>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <p className="text-xs sm:text-sm text-gray-600 mb-1">Total Students</p>
            <p className="text-2xl sm:text-3xl font-bold text-primary">{analytics?.totalStudents || 0}</p>
          </Card>
          <Card>
            <p className="text-xs sm:text-sm text-gray-600 mb-1">Class Average</p>
            <p className="text-2xl sm:text-3xl font-bold text-secondary">{analytics?.avgScore || 0}%</p>
          </Card>
          <Card>
            <p className="text-xs sm:text-sm text-gray-600 mb-1">Completion Rate</p>
            <p className="text-2xl sm:text-3xl font-bold text-primary">{analytics?.completionRate || 0}%</p>
          </Card>
          <Card>
            <p className="text-xs sm:text-sm text-gray-600 mb-1">Total Submissions</p>
            <p className="text-2xl sm:text-3xl font-bold text-green-600">{analytics?.totalSubmissions || 0}</p>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card>
            <h2 className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-3 sm:mb-4">{<AppIcon glyph="📊" />} Weekly Avg Score</h2>
            <div className="h-64 sm:h-72 lg:h-80">
              <Bar data={subjectPerformanceData} options={chartOptions} />
            </div>
          </Card>
          <Card>
            <h2 className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-3 sm:mb-4">{<AppIcon glyph="👥" />} Score Distribution</h2>
            <div className="h-64 sm:h-72 lg:h-80 flex items-center justify-center">
              {(analytics?.scoreDistribution.excellent || 0) + (analytics?.scoreDistribution.good || 0) + (analytics?.scoreDistribution.needHelp || 0) > 0 ? (
                <Doughnut data={distributionData} options={chartOptions} />
              ) : (
                <div className="text-center text-gray-500">
                  <p className="text-4xl mb-2">{<AppIcon glyph="📊" />}</p>
                  <p>No submissions yet</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        <Card>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-3 sm:mb-4">{<AppIcon glyph="📈" />} Weekly Submissions</h2>
          <div className="h-64 sm:h-72 lg:h-80">
            <Line data={progressData} options={chartOptions} />
          </div>
        </Card>

        {/* Top Performers */}
        <Card>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-3 sm:mb-4">{<AppIcon glyph="🏆" />} Top Performers</h2>
          {(analytics?.topPerformers || []).length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-6">No submissions yet to rank students</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
              {(analytics?.topPerformers || []).map((student, index) => (
                <div key={student.id} className="p-3 sm:p-4 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg border-2 border-purple-200">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm sm:text-base font-bold text-primary">{student.name}</p>
                    <Badge variant="success" size="sm">{student.avgScore}%</Badge>
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">
                    <p>Tests Completed: {student.testsCompleted}</p>
                    <p className="text-purple-600 font-medium">Rank #{index + 1}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Students Needing Attention */}
        <Card>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-3 sm:mb-4">{<AppIcon glyph="⚠️" />} Students Needing Attention</h2>
          {(analytics?.needingAttention || []).length === 0 ? (
            <div className="text-center py-6">
              <p className="text-4xl mb-2">{<AppIcon glyph="✅" />}</p>
              <p className="text-gray-600">All students are performing well!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(analytics?.needingAttention || []).map((student) => (
                <div key={student.id} className="p-3 sm:p-4 bg-red-50 rounded-lg border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                  <div className="flex-1">
                    <p className="text-sm sm:text-base font-bold text-primary">{student.name}</p>
                    <p className="text-xs sm:text-sm text-gray-600">{student.testsCompleted} tests completed</p>
                  </div>
                  <Badge variant="danger" size="sm">{student.avgScore}% avg</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default TeacherAnalyticsPage;
