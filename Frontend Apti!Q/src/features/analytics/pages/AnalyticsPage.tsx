import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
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
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { StatCard } from '../../../shared/ui/StatCard';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { Card } from '../../../shared/ui/Card';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend
);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'top' as const } },
};

const AnalyticsPage = () => {
  const { data: analytics, isLoading } = useQuery({
    queryKey: [QUERY_KEYS.ANALYTICS],
    queryFn: api.analytics.get,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  // Subject accuracy bar chart
  const subjectBarData = {
    labels: analytics?.subjectPerformance.map(s => s.subject) || [],
    datasets: [
      {
        label: 'Avg Score (%)',
        data: analytics?.subjectPerformance.map(s => s.avgScore) || [],
        backgroundColor: 'rgba(155, 89, 182, 0.8)',
        borderColor: 'rgba(155, 89, 182, 1)',
        borderWidth: 2,
      },
      {
        label: 'Best Score (%)',
        data: analytics?.subjectPerformance.map(s => s.bestScore) || [],
        backgroundColor: 'rgba(46, 204, 113, 0.6)',
        borderColor: 'rgba(46, 204, 113, 1)',
        borderWidth: 2,
      },
    ],
  };

  // Performance over time line chart
  const perfLineData = {
    labels: analytics?.performanceOverTime.map(p => p.date) || [],
    datasets: [
      {
        label: 'Score (%)',
        data: analytics?.performanceOverTime.map(p => p.score) || [],
        borderColor: 'rgba(44, 62, 80, 1)',
        backgroundColor: 'rgba(44, 62, 80, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 4,
      },
    ],
  };

  // Difficulty breakdown doughnut
  const diff = analytics?.difficultyBreakdown;
  const diffDoughnutData = {
    labels: ['Easy', 'Medium', 'Hard'],
    datasets: [
      {
        data: [diff?.EASY || 0, diff?.MEDIUM || 0, diff?.HARD || 0],
        backgroundColor: [
          'rgba(46, 204, 113, 0.8)',
          'rgba(241, 196, 15, 0.8)',
          'rgba(231, 76, 60, 0.8)',
        ],
        borderWidth: 2,
        borderColor: '#fff',
      },
    ],
  };

  const avgTime = analytics?.totalTimeSpentMinutes && analytics.totalTests
    ? Math.round(analytics.totalTimeSpentMinutes / analytics.totalTests)
    : 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-primary"><AppIcon glyph="chart-combined" /> Analytics</h1>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        <StatCard title="Tests Completed" value={analytics?.totalTests || 0} icon="📝" />
        <StatCard title="Overall Accuracy" value={`${analytics?.averageScore || 0}%`} icon="🎯" />
        <StatCard title="Highest Score" value={`${analytics?.highestScore || 0}%`} icon="🏆" />
        <StatCard title="Time Spent" value={`${Math.round((analytics?.totalTimeSpentMinutes || 0) / 60)}h`} icon="⏱️" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Subject performance */}
        <Card>
          <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="📚" />} Subject Performance</h2>
          {(analytics?.subjectPerformance.length || 0) > 0 ? (
            <div className="h-64">
              <Bar data={subjectBarData} options={chartOptions} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              No subject data yet — take some tests!
            </div>
          )}
        </Card>

        {/* Performance over time */}
        <Card>
          <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="📈" />} Performance Over Time</h2>
          {(analytics?.performanceOverTime.length || 0) > 0 ? (
            <div className="h-64">
              <Line data={perfLineData} options={chartOptions} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              No recent test data (last 30 days)
            </div>
          )}
        </Card>

        {/* Difficulty accuracy */}
        <Card>
          <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="🎯" />} Accuracy by Difficulty</h2>
          {(diff?.EASY || 0) + (diff?.MEDIUM || 0) + (diff?.HARD || 0) > 0 ? (
            <div className="h-64 flex items-center justify-center">
              <Doughnut data={diffDoughnutData} options={chartOptions} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              No difficulty data yet
            </div>
          )}
        </Card>

        {/* Summary stats */}
        <Card>
          <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="📋" />} Summary</h2>
          <div className="space-y-3">
            {[
              { label: 'Average Score', value: `${analytics?.averageScore || 0}%`, color: 'text-secondary' },
              { label: 'Highest Score', value: `${analytics?.highestScore || 0}%`, color: 'text-emerald-600' },
              { label: 'Lowest Score', value: `${analytics?.lowestScore || 0}%`, color: 'text-red-500' },
              { label: 'Avg Time / Test', value: `${avgTime} min`, color: 'text-primary' },
              { label: 'Total Time', value: `${analytics?.totalTimeSpentMinutes || 0} min`, color: 'text-primary' },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <span className="text-sm text-gray-600">{item.label}</span>
                <span className={`text-sm font-bold ${item.color}`}>{item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsPage;
