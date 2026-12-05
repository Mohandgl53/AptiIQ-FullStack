import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { StatCard } from '../../../shared/ui/StatCard';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { Badge } from '../../../shared/ui/Badge';
import { DashboardNav } from '../components/DashboardNav';
import { useAuthStore } from '../../auth/store/authStore';

import type { DashboardStats } from '../../../shared/types';

const ActivityIcon = ({ type }: { type: string }) => {
  const icons = {
    test: '📝',
    lesson: '📖',
    achievement: '🏆',
  };
  return <span className="text-2xl"><AppIcon glyph={icons[type as keyof typeof icons] || '📌'} /></span>;
};

const getRelativeTime = (timestamp: string) => {
  const now = new Date();
  const past = new Date(timestamp);
  const diffInDays = Math.floor((now.getTime() - past.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffInDays === 0) return 'Today';
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays} days ago`;
  return past.toLocaleDateString();
};

// Smart recommendation engine
const getRecommendation = (stats: DashboardStats | undefined) => {
  const weakestSubject = stats?.weakestSubject || 'Verbal Ability';
  const accuracy = stats?.accuracy || 0;
  const streak = stats?.currentStreak || 0;
  const totalTests = stats?.totalTests || 0;

  // Priority 1: Maintain streak
  if (streak > 0 && streak < 30) {
    return {
      type: 'streak',
      title: `Keep your ${streak}-day streak alive`,
      description: 'Practice for 10 minutes today to maintain momentum',
      action: 'Quick Practice',
      actionUrl: '/subjects',
      icon: '🔥',
      urgency: 'high',
    };
  }

  // Priority 2: Improve weakness
  if (accuracy < 75) {
    return {
      type: 'improvement',
      title: `Improve ${weakestSubject}`,
      description: `You're at ${accuracy}% accuracy. Complete 3 lessons to reach mastery.`,
      action: `Practice ${weakestSubject}`,
      actionUrl: '/subjects',
      icon: '📚',
      urgency: 'medium',
    };
  }

  // Priority 3: Take test
  if (totalTests < 5) {
    return {
      type: 'test',
      title: 'Take your next test',
      description: 'Build confidence with regular practice tests',
      action: 'Start Test',
      actionUrl: '/test',
      icon: '🎯',
      urgency: 'medium',
    };
  }

  // Default: General improvement
  return {
    type: 'general',
    title: 'Continue your progress',
    description: 'You\'re doing great! Keep practicing to improve further.',
    action: 'Start Learning',
    actionUrl: '/subjects',
    icon: '✨',
    urgency: 'low',
  };
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  
  // Redirect teachers to their dashboard
  useEffect(() => {
    if (user?.role === 'teacher') {
      navigate('/teacher/dashboard', { replace: true });
    }
  }, [user, navigate]);
  
  const { data: stats, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD],
    queryFn: api.dashboard.getStats,
  });

  const { data: analytics } = useQuery({
    queryKey: ['student-analytics'],
    queryFn: api.analytics.get,
    enabled: !isLoading,
  });
  
  // Don't render student dashboard for teachers
  if (user?.role === 'teacher') {
    return null;
  }
  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
        <SkeletonCard />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="text-center py-12">
        <p className="text-xl text-gray-600 mb-4">Unable to load dashboard</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </Card>
    );
  }

  const hasActivity = stats?.recentActivity && (stats.recentActivity as any)?.length > 0;
  const recommendation = getRecommendation(stats as any);
  
  // Derive percentile from leaderboard rank if available, otherwise null
  const userPercentile: number | null = null;

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      {/* Left Navigation - Sidebar hidden on mobile, but floating button always visible */}
      <DashboardNav />

      {/* Main Content */}
      <div className="flex-1 space-y-4 sm:space-y-6 lg:space-y-8 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
      {/* Header - Calm, disciplined tone */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary">Dashboard</h1>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">Your daily improvement starts here</p>
      </motion.div>

      {/* 🎯 STRATEGIC SECTION 1: SMART RECOMMENDATION (Behavior Engine) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className={`border-l-4 ${
          recommendation.urgency === 'high' ? 'border-orange-500 bg-orange-50/30' :
          recommendation.urgency === 'medium' ? 'border-blue-500 bg-blue-50/30' :
          'border-green-500 bg-green-50/30'
        }`}>
          <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
            <div className="text-3xl sm:text-4xl lg:text-5xl flex-shrink-0"><AppIcon glyph={recommendation.icon} /></div>
            <div className="flex-1">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                    Recommended For You
                  </p>
                  <h3 className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-2">
                    {recommendation.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-700 mb-3 sm:mb-4">
                    {recommendation.description}
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate(recommendation.actionUrl)}
                className="shadow-md w-full sm:w-auto text-sm"
              >
                {recommendation.action} →
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* 🎯 STRATEGIC SECTION 2: PERFORMANCE SNAPSHOT (Tier-based hierarchy) */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 sm:mb-4">
          <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-primary">Performance Snapshot</h2>
          {userPercentile && (
            <motion.p
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="text-xs sm:text-sm text-secondary font-medium"
            >
              {<AppIcon glyph="⭐" />} Top {userPercentile}% this week
            </motion.p>
          )}
        </div>
        
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Tier 1: Streak - Emotional anchor with protective messaging */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="relative">
              <Card hover className="border-2 border-orange-200">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-xs sm:text-sm text-gray-600 mb-1">Current Streak</p>
                    <motion.p
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.4 }}
                      className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-1 sm:mb-2"
                    >
                      {stats?.currentStreak || 0}
                      <span className="text-base sm:text-lg lg:text-xl text-gray-600"> days</span>
                    </motion.p>
                    {(stats?.currentStreak || 0) > 0 && (
                      <p className="text-xs text-orange-600 font-medium">
                        {<AppIcon glyph="🔥" />} Keep it alive today
                      </p>
                    )}
                  </div>
                  <span className="text-2xl sm:text-3xl lg:text-4xl">{<AppIcon glyph="🔥" />}</span>
                </div>
              </Card>
              <div className="absolute inset-0 bg-gradient-to-br from-orange-100 to-transparent rounded-lg -z-10 opacity-40" />
            </div>
          </motion.div>

          {/* Tier 1: Accuracy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <StatCard
              title="Accuracy"
              value={`${(stats as any)?.accuracy || 0}%`}
              icon="🎯"
              trend="up"
              trendValue="+3.2%"
            />
          </motion.div>

          {/* Tier 2: Total Tests */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <StatCard
              title="Tests Completed"
              value={stats?.totalTests || 0}
              icon="📝"
            />
          </motion.div>

          {/* Tier 2: Improvement Opportunity (not "weakness") */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <Card hover>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 mb-1">Improvement Focus</p>
                  <p className="text-base sm:text-lg lg:text-xl font-bold text-primary mb-1 sm:mb-2">
                    {(stats as any)?.weakestSubject || 'N/A'}
                  </p>
                  {(() => {
                    const subjectPerf = analytics?.subjectPerformance?.find(
                      s => s.subject === (stats as any)?.weakestSubject
                    );
                    const pct = subjectPerf?.avgScore ?? (stats as any)?.accuracy ?? 0;
                    return (
                      <>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm sm:text-base lg:text-lg font-bold text-accent">{pct}%</span>
                          <span className="text-xs text-gray-600">{subjectPerf?.tests ?? 0} tests</span>
                        </div>
                        <div className="bg-gray-200 rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 1, delay: 0.6 }}
                            className="bg-accent h-2 rounded-full"
                          />
                        </div>
                      </>
                    );
                  })()}
                </div>
                <span className="text-xl sm:text-2xl lg:text-3xl">{<AppIcon glyph="📚" />}</span>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>

      {/* 🎯 NEW SECTION: AREAS TO IMPROVE (Based on real analytics) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-primary mb-2 sm:mb-3">{<AppIcon glyph="📊" />} Areas to Improve</h2>
        <p className="text-xs sm:text-sm text-gray-600 mb-4">Based on your recent test performance</p>

        {!analytics || analytics.subjectPerformance.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-3xl mb-3">{<AppIcon glyph="📊" />}</p>
            <p className="text-sm text-gray-600 mb-2">No test data yet</p>
            <p className="text-xs text-gray-500 mb-4">Complete some tests to see your subject-wise performance here</p>
            <Button variant="primary" size="sm" onClick={() => navigate('/test')}>Take a Test</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            {[...analytics.subjectPerformance]
              .sort((a, b) => a.avgScore - b.avgScore)
              .map((subj) => {
                const isWeak = subj.avgScore < 60;
                const isMedium = subj.avgScore >= 60 && subj.avgScore < 80;
                const isStrong = subj.avgScore >= 80;
                return (
                  <Card
                    key={subj.subject}
                    className={`border-l-4 ${isWeak ? 'border-red-400' : isMedium ? 'border-orange-400' : 'border-green-400'}`}
                  >
                    <div className="flex flex-col sm:flex-row items-start gap-3">
                      <div className="text-2xl sm:text-3xl"><AppIcon glyph={isWeak ? '⚠️' : isMedium ? '📉' : '✅'} /></div>
                      <div className="flex-1 w-full">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          <h3 className="text-sm sm:text-base lg:text-lg font-bold text-primary">{subj.subject}</h3>
                          <Badge
                            variant={isWeak ? 'danger' : isMedium ? 'warning' : 'success'}
                            className="text-xs"
                          >
                            {subj.avgScore}% Avg Score
                          </Badge>
                        </div>
                        <div className="space-y-1.5 mb-3">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">Tests taken</span>
                            <span className="font-medium">{subj.tests}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">Best score</span>
                            <span className={`font-medium ${isStrong ? 'text-green-600' : isMedium ? 'text-orange-600' : 'text-red-600'}`}>
                              {subj.bestScore}%
                            </span>
                          </div>
                          <div className="bg-gray-200 rounded-full h-1.5 mt-2">
                            <div
                              className={`h-1.5 rounded-full ${isWeak ? 'bg-red-400' : isMedium ? 'bg-orange-400' : 'bg-green-400'}`}
                              style={{ width: `${subj.avgScore}%` }}
                            />
                          </div>
                        </div>
                        <Button
                          variant={isStrong ? 'outline' : 'primary'}
                          size="sm"
                          onClick={() => navigate('/subjects')}
                          className="w-full text-xs sm:text-sm"
                        >
                          {isStrong ? 'Continue Practicing →' : `Improve ${subj.subject} →`}
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}

            {/* Study Plan — always shown */}
            <Card className="border-l-4 border-blue-400 bg-blue-50/30">
              <div className="flex flex-col sm:flex-row items-start gap-3">
                <div className="text-2xl sm:text-3xl">{<AppIcon glyph="📝" />}</div>
                <div className="flex-1 w-full">
                  <h3 className="text-sm sm:text-base lg:text-lg font-bold text-primary mb-2">Recommended Study Plan</h3>
                  <p className="text-xs sm:text-sm text-gray-700 mb-3">
                    Based on your performance, focus on these areas:
                  </p>
                  <div className="space-y-2">
                    {[...analytics.subjectPerformance]
                      .sort((a, b) => a.avgScore - b.avgScore)
                      .slice(0, 3)
                      .map((subj, i) => (
                        <div key={subj.subject} className="flex items-start gap-2 p-2 bg-white rounded-lg">
                          <span className="text-base">{['1️⃣', '2️⃣', '3️⃣'][i]}</span>
                          <div className="flex-1">
                            <p className="font-medium text-primary text-xs sm:text-sm">{subj.subject}</p>
                            <p className="text-xs text-gray-600">Current avg: {subj.avgScore}% — aim for 80%+</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </motion.div>

      {/* 🎯 STRATEGIC SECTION 3: RECENT ACTIVITY */}
      <div>
        {/* Recent Activity */}
        <Card>
          <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-primary mb-4 sm:mb-6">Recent Activity</h2>
          
          {hasActivity ? (
            <div className="space-y-3">
              <AnimatePresence>
                {(stats as any)?.recentActivity?.slice(0, 4).map((activity: any, i: number) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: 0.4 + i * 0.1 }}
                    className="flex items-center gap-3 sm:gap-4 p-2.5 sm:p-3 bg-gray-50 rounded-lg hover:bg-gray-100 hover:shadow-sm transition-smooth cursor-pointer group active:scale-98"
                    onClick={() => {
                      if (activity.type === 'test') navigate('/test');
                      if (activity.type === 'lesson') navigate('/subjects');
                    }}
                  >
                    <div className="flex-shrink-0">
                      <ActivityIcon type={activity.type} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-primary text-sm group-hover:text-secondary transition-smooth truncate">
                        {activity.title}
                      </p>
                      <p className="text-xs text-gray-600">
                        {getRelativeTime(activity.timestamp)}
                      </p>
                    </div>
                    {activity.score && (
                      <Badge variant="success" size="sm" className="flex-shrink-0">{activity.score}%</Badge>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="text-center py-8 sm:py-12">
              <p className="text-3xl sm:text-4xl mb-4">{<AppIcon glyph="📝" />}</p>
              <p className="text-sm sm:text-base text-gray-700 font-medium mb-2">No activity yet</p>
              <p className="text-xs sm:text-sm text-gray-600 mb-6">
                Your learning journey starts here
              </p>
              <Button variant="secondary" onClick={() => navigate('/subjects')} className="w-full sm:w-auto">
                Start Learning
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
    </div>
  );
};
