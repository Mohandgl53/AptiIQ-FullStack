import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { DashboardNav } from '../../dashboard/components/DashboardNav';
import { useNavigate } from 'react-router-dom';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';

const StudentAnalyticsPage = () => {
  const navigate = useNavigate();

  const { data: analytics, isLoading } = useQuery({
    queryKey: [QUERY_KEYS.ANALYTICS],
    queryFn: api.analytics.get,
  });

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-blue-600';
    if (score >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getScoreBg = (score: number) => {
    if (score >= 85) return 'bg-green-500';
    if (score >= 70) return 'bg-blue-500';
    if (score >= 60) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getTestTypeIcon = (type: string) => {
    if (type === 'FULL') return '🏢';
    if (type === 'PRACTICE') return '📝';
    if (type === 'CHAPTER') return '🎯';
    if (type === 'CLASS_TEST') return '🏫';
    return '📋';
  };

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <DashboardNav />
        <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  const recentTests = analytics?.recentTests || [];
  const subjectPerformance = analytics?.subjectPerformance || [];

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <DashboardNav />
      <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary mb-1 sm:mb-2"><AppIcon glyph="chart-pie" /> Test Analytics</h1>
          <p className="text-xs sm:text-sm text-gray-600">Detailed analysis of all your completed tests</p>
        </motion.div>

        {/* Overall Stats */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card className="text-center">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Total Tests</p>
              <p className="text-2xl sm:text-3xl font-bold text-primary">{analytics?.totalTests || 0}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Average Score</p>
              <p className={`text-2xl sm:text-3xl font-bold ${getScoreColor(analytics?.averageScore || 0)}`}>{analytics?.averageScore || 0}%</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Highest Score</p>
              <p className="text-2xl sm:text-3xl font-bold text-green-600">{analytics?.highestScore || 0}%</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Time Spent</p>
              <p className="text-2xl sm:text-3xl font-bold text-secondary">{formatTime(analytics?.totalTimeSpentMinutes || 0)}</p>
            </Card>
          </div>
        </motion.div>

        {/* Subject-wise Performance */}
        {subjectPerformance.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <h2 className="text-base sm:text-lg font-bold text-primary mb-3 sm:mb-4">{<AppIcon glyph="📚" />} Subject-wise Performance</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {subjectPerformance.map((subject, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="text-sm sm:text-base font-medium text-primary">{subject.subject}</p>
                        <p className="text-xs text-gray-600">{subject.tests} tests completed</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="text-center p-2 bg-white rounded">
                        <p className={`text-lg font-bold ${getScoreColor(subject.avgScore)}`}>{subject.avgScore}%</p>
                        <p className="text-xs text-gray-600">Avg Score</p>
                      </div>
                      <div className="text-center p-2 bg-white rounded">
                        <p className="text-lg font-bold text-green-600">{subject.bestScore}%</p>
                        <p className="text-xs text-gray-600">Best Score</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        )}

        {/* Difficulty Breakdown */}
        {analytics?.difficultyBreakdown && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card>
              <h2 className="text-base sm:text-lg font-bold text-primary mb-3 sm:mb-4">{<AppIcon glyph="🎯" />} Accuracy by Difficulty</h2>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(analytics.difficultyBreakdown).map(([level, accuracy]) => (
                  <div key={level} className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className={`text-2xl font-bold ${getScoreColor(accuracy)}`}>{accuracy}%</p>
                    <p className="text-xs text-gray-600 mt-1">{level.charAt(0) + level.slice(1).toLowerCase()}</p>
                    <div className="mt-2 bg-gray-200 rounded-full h-2">
                      <div className={`h-2 rounded-full ${getScoreBg(accuracy)}`} style={{ width: `${accuracy}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        )}

        {/* Recent Tests */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base sm:text-lg font-bold text-primary">{<AppIcon glyph="📝" />} Recent Tests ({recentTests.length})</h2>
              <Button variant="outline" size="sm" onClick={() => navigate('/test')}>Take New Test</Button>
            </div>

            {recentTests.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-4xl mb-3">{<AppIcon glyph="📝" />}</p>
                <p className="text-gray-600 mb-4">No tests completed yet</p>
                <Button variant="primary" onClick={() => navigate('/test')}>Take Your First Test</Button>
              </div>
            ) : (
              <div className="space-y-4">
                {recentTests.map((test, index) => (
                  <motion.div key={test.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + index * 0.05 }} className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-all">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div className="flex items-start gap-2 sm:gap-3">
                        <span className="text-2xl"><AppIcon glyph={getTestTypeIcon(test.testType)} /></span>
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-primary">
                            {test.subject || test.testType} {test.chapter ? `— ${test.chapter}` : ''}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" size="sm">{test.testType}</Badge>
                            {test.completedAt && <span className="text-xs text-gray-500">{new Date(test.completedAt).toLocaleDateString()}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="text-center sm:text-right">
                        <p className={`text-2xl sm:text-3xl font-bold ${getScoreColor(test.score)}`}>{test.score}%</p>
                        <p className="text-xs text-gray-600">Score</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
                      <div className="p-2 bg-green-50 rounded">
                        <p className="text-lg font-bold text-green-600">{test.correctAnswers}</p>
                        <p className="text-xs text-gray-600">Correct</p>
                      </div>
                      <div className="p-2 bg-red-50 rounded">
                        <p className="text-lg font-bold text-red-600">{test.incorrectAnswers}</p>
                        <p className="text-xs text-gray-600">Wrong</p>
                      </div>
                      <div className="p-2 bg-gray-50 rounded">
                        <p className="text-lg font-bold text-gray-600">{test.totalQuestions - test.correctAnswers - test.incorrectAnswers}</p>
                        <p className="text-xs text-gray-600">Skipped</p>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <Button variant="outline" size="sm" className="w-full"
                        onClick={() => navigate(test.isTeacherTest ? `/student/tests/${test.id}/result` : `/test/${test.id}/results`)}>
                        View Detailed Analysis →
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default StudentAnalyticsPage;
